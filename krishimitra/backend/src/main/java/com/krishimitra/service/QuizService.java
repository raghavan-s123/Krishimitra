
package com.krishimitra.service;

import com.krishimitra.dto.QuizCreateRequest;
import com.krishimitra.dto.QuizResponse;
import com.krishimitra.entity.CourseModule;
import com.krishimitra.entity.Quiz;
import com.krishimitra.entity.QuizOption;
import com.krishimitra.entity.QuizQuestion;
import com.krishimitra.repository.CourseModuleRepository;
import com.krishimitra.repository.EnrollmentRepository;
import com.krishimitra.repository.QuizRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class QuizService {

    private final QuizRepository quizRepository;
    private final CourseModuleRepository moduleRepository;
    private final EnrollmentRepository enrollmentRepository;

    @Transactional
    public QuizResponse createQuiz(
            Long moduleId,
            QuizCreateRequest request) {

        CourseModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new RuntimeException("Module not found"));

        validateQuiz(request);

        if (quizRepository.existsByModuleIdAndTitleIgnoreCase(
                moduleId, request.getTitle().trim())) {
            throw new IllegalStateException(
                    "A quiz with this title already exists in this module"
            );
        }

        Quiz quiz = new Quiz();
        quiz.setModule(module);
        quiz.setTitle(request.getTitle().trim());
        quiz.setDescription(request.getDescription());
        quiz.setDurationMinutes(request.getDurationMinutes());
        quiz.setPassingMarks(request.getPassingMarks());
        quiz.setPublished(false);

        int totalMarks = 0;

        for (QuizCreateRequest.QuestionRequest questionRequest
                : request.getQuestions()) {

            QuizQuestion question = new QuizQuestion();
            question.setQuiz(quiz);
            question.setQuestionText(
                    questionRequest.getQuestionText().trim()
            );
            question.setExplanation(questionRequest.getExplanation());
            question.setMarks(questionRequest.getMarks());
            question.setQuestionOrder(questionRequest.getQuestionOrder());

            for (QuizCreateRequest.OptionRequest optionRequest
                    : questionRequest.getOptions()) {

                QuizOption option = new QuizOption();
                option.setQuestion(question);
                option.setOptionLabel(
                        optionRequest.getOptionLabel().toUpperCase()
                );
                option.setOptionText(optionRequest.getOptionText().trim());
                option.setCorrect(optionRequest.isCorrect());

                question.getOptions().add(option);
            }

            quiz.getQuestions().add(question);
            totalMarks += question.getMarks();
        }

        quiz.setTotalMarks(totalMarks);

        Quiz savedQuiz = quizRepository.save(quiz);

        return QuizResponse.from(savedQuiz);
    }

    @Transactional(readOnly = true)
public List<QuizResponse> getQuizzesForAdmin(Long moduleId) {

    if (!moduleRepository.existsById(moduleId)) {
        throw new RuntimeException("Module not found");
    }

    return quizRepository
            .findByModuleIdOrderByCreatedAtDesc(moduleId)
            .stream()
            .map(QuizResponse::from)
            .toList();
}

    @Transactional
    public QuizResponse publishQuiz(Long quizId, boolean published) {

        Quiz quiz = getQuizEntity(quizId);

        if (published && quiz.getQuestions().isEmpty()) {
            throw new IllegalStateException(
                    "Cannot publish a quiz without questions"
            );
        }

        quiz.setPublished(published);

        return QuizResponse.from(quizRepository.save(quiz));
    }

    @Transactional(readOnly = true)
    public List<QuizResponse> getPublishedQuizzes(
            Long moduleId, Long studentId) {

        CourseModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new RuntimeException("Module not found"));

        checkEnrollment(module, studentId);

        return quizRepository
                .findByModuleIdAndPublishedTrueOrderByCreatedAtDesc(moduleId)
                .stream()
                .map(QuizResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public QuizResponse getPublishedQuiz(Long quizId, Long studentId) {

        Quiz quiz = getQuizEntity(quizId);

        if (!quiz.isPublished()) {
            throw new RuntimeException("Quiz is not published");
        }

        checkEnrollment(quiz.getModule(), studentId);

        return QuizResponse.from(quiz);
    }

    private void checkEnrollment(CourseModule module, Long studentId) {

        Long courseId = module.getCourse().getId();

        boolean enrolled = enrollmentRepository
                .existsByStudentIdAndCourseId(studentId, courseId);

        if (!enrolled) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You must enroll in this course to access its quizzes"
            );
        }
    }

    private Quiz getQuizEntity(Long quizId) {
        return quizRepository.findById(quizId)
                .orElseThrow(() -> new RuntimeException("Quiz not found"));
    }

    private void validateQuiz(QuizCreateRequest request) {

        if (request == null) {
            throw new IllegalArgumentException("Quiz details are required");
        }

        if (request.getTitle() == null ||
                request.getTitle().isBlank()) {
            throw new IllegalArgumentException("Quiz title is required");
        }

        if (request.getDurationMinutes() == null ||
                request.getDurationMinutes() < 1 ||
                request.getDurationMinutes() > 180) {
            throw new IllegalArgumentException(
                    "Quiz duration must be between 1 and 180 minutes"
            );
        }

        if (request.getQuestions() == null ||
                request.getQuestions().isEmpty()) {
            throw new IllegalArgumentException(
                    "A quiz must contain at least one question"
            );
        }

        Set<Integer> questionOrders = new HashSet<>();
        int totalMarks = 0;

        for (QuizCreateRequest.QuestionRequest question
                : request.getQuestions()) {

            if (question.getQuestionText() == null ||
                    question.getQuestionText().isBlank()) {
                throw new IllegalArgumentException(
                        "Question text is required"
                );
            }

            if (question.getMarks() == null || question.getMarks() < 1) {
                throw new IllegalArgumentException(
                        "Every question must have at least one mark"
                );
            }

            if (question.getQuestionOrder() == null ||
                    question.getQuestionOrder() < 1 ||
                    !questionOrders.add(question.getQuestionOrder())) {
                throw new IllegalArgumentException(
                        "Question orders must be unique positive numbers"
                );
            }

            if (question.getOptions() == null ||
                    question.getOptions().size() != 4) {
                throw new IllegalArgumentException(
                        "Every question must have exactly four options"
                );
            }

            Set<String> labels = new HashSet<>();
            int correctAnswers = 0;

            for (QuizCreateRequest.OptionRequest option
                    : question.getOptions()) {

                if (option.getOptionLabel() == null ||
                        option.getOptionText() == null ||
                        option.getOptionText().isBlank()) {
                    throw new IllegalArgumentException(
                            "Every option needs a label and text"
                    );
                }

                String label = option.getOptionLabel().toUpperCase();

                if (!List.of("A", "B", "C", "D").contains(label) ||
                        !labels.add(label)) {
                    throw new IllegalArgumentException(
                            "Options must have unique labels A, B, C and D"
                    );
                }

                if (option.isCorrect()) {
                    correctAnswers++;
                }
            }

            if (correctAnswers != 1) {
                throw new IllegalArgumentException(
                        "Every question must have exactly one correct answer"
                );
            }

            totalMarks += question.getMarks();
        }

        if (request.getPassingMarks() == null ||
                request.getPassingMarks() < 0 ||
                request.getPassingMarks() > totalMarks) {
            throw new IllegalArgumentException(
                    "Passing marks must be between zero and total marks"
            );
        }
    }
}
