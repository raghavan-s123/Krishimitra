
package com.krishimitra.service;

import com.krishimitra.dto.QuizAnswerRequest;
import com.krishimitra.dto.QuizAttemptStartResponse;
import com.krishimitra.dto.QuizResponse;
import com.krishimitra.dto.QuizResultResponse;
import com.krishimitra.entity.*;
import com.krishimitra.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import com.krishimitra.dto.QuizAttemptHistoryResponse;

@Service
@RequiredArgsConstructor
public class QuizAttemptService {

    private final QuizAttemptRepository attemptRepository;
    private final QuizRepository quizRepository;
    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final QuizAnswerRepository answerRepository;

    @Transactional
    public QuizAttemptStartResponse startAttempt(
            Long quizId, Long studentId) {

        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new RuntimeException("Quiz not found"));

        if (!quiz.isPublished()) {
            throw new IllegalStateException("This quiz is not published");
        }

        checkEnrollment(quiz, studentId);

        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        if (student.getRole() != User.Role.STUDENT) {
            throw new AccessDeniedException(
                    "Only students can attempt quizzes"
            );
        }

        List<QuizAttempt> existingAttempts =
                attemptRepository.findByStudentIdAndQuizIdAndStatus(
                        studentId,
                        quizId,
                        QuizAttempt.AttemptStatus.IN_PROGRESS
                );

        LocalDateTime now = LocalDateTime.now();

        for (QuizAttempt existing : existingAttempts) {

            LocalDateTime expiry = existing.getStartedAt()
                    .plusMinutes(quiz.getDurationMinutes());

            if (now.isBefore(expiry)) {
                return buildStartResponse(quiz, existing);
            }

            existing.setStatus(QuizAttempt.AttemptStatus.TIMED_OUT);
            existing.setSubmittedAt(expiry);
            attemptRepository.save(existing);
        }

        QuizAttempt attempt = new QuizAttempt();
        attempt.setQuiz(quiz);
        attempt.setStudent(student);
        attempt.setStartedAt(now);
        attempt.setTotalMarks(quiz.getTotalMarks());
        attempt.setScore(0);
        attempt.setPassed(false);
        attempt.setStatus(QuizAttempt.AttemptStatus.IN_PROGRESS);

        QuizAttempt savedAttempt = attemptRepository.save(attempt);

        return buildStartResponse(quiz, savedAttempt);
    }

    @Transactional
    public QuizResultResponse submitAttempt(
            Long attemptId,
            Long studentId,
            QuizAnswerRequest request) {

        QuizAttempt attempt = attemptRepository
                .findByIdAndStudentId(attemptId, studentId)
                .orElseThrow(() -> new RuntimeException(
                        "Quiz attempt not found"
                ));

        if (attempt.getStatus() != QuizAttempt.AttemptStatus.IN_PROGRESS) {
            throw new IllegalStateException(
                    "This quiz attempt has already been submitted"
            );
        }

        Quiz quiz = attempt.getQuiz();

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiry = attempt.getStartedAt()
                .plusMinutes(quiz.getDurationMinutes());

        boolean timedOut = !now.isBefore(expiry);

        List<QuizAnswerRequest.AnswerItem> submittedAnswers =
                request == null || request.getAnswers() == null
                        ? List.of()
                        : request.getAnswers();

        Map<Long, Long> selectedOptions = new HashMap<>();

        for (QuizAnswerRequest.AnswerItem item : submittedAnswers) {

            if (item == null || item.getQuestionId() == null) {
                throw new IllegalArgumentException(
                        "Every answer must contain a question ID"
                );
            }

            if (selectedOptions.containsKey(item.getQuestionId())) {
                throw new IllegalArgumentException(
                        "Duplicate answer for a question"
                );
            }

            selectedOptions.put(
                    item.getQuestionId(),
                    item.getSelectedOptionId()
            );
        }

        List<QuizResultResponse.QuestionResult> results =
                new ArrayList<>();

        int score = 0;

        for (QuizQuestion question : quiz.getQuestions()) {

            Long selectedOptionId =
                    selectedOptions.get(question.getId());

            QuizOption selectedOption = null;

            if (selectedOptionId != null && !timedOut) {

                selectedOption = question.getOptions()
                        .stream()
                        .filter(option ->
                                option.getId().equals(selectedOptionId))
                        .findFirst()
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Selected option does not belong to this question"
                        ));
            }

            QuizOption correctOption = question.getOptions()
                    .stream()
                    .filter(QuizOption::isCorrect)
                    .findFirst()
                    .orElseThrow(() -> new IllegalStateException(
                            "Quiz question has no correct answer"
                    ));

            boolean correct = selectedOption != null
                    && selectedOption.isCorrect();

            int marksAwarded = correct ? question.getMarks() : 0;

            score += marksAwarded;

            QuizAnswer answer = new QuizAnswer();
            answer.setAttempt(attempt);
            answer.setQuestion(question);
            answer.setSelectedOption(selectedOption);
            answer.setCorrect(correct);
            answer.setMarksAwarded(marksAwarded);
            answerRepository.save(answer);

            results.add(new QuizResultResponse.QuestionResult(
                    question.getId(),
                    question.getQuestionText(),
                    selectedOption == null ? null : selectedOption.getId(),
                    correctOption.getId(),
                    correctOption.getOptionLabel(),
                    correctOption.getOptionText(),
                    question.getExplanation(),
                    correct,
                    marksAwarded,
                    question.getMarks()
            ));
        }

        attempt.setScore(score);
        attempt.setTotalMarks(quiz.getTotalMarks());
        attempt.setPassed(score >= quiz.getPassingMarks());
        attempt.setStatus(
                timedOut
                        ? QuizAttempt.AttemptStatus.TIMED_OUT
                        : QuizAttempt.AttemptStatus.SUBMITTED
        );
        attempt.setSubmittedAt(timedOut ? expiry : now);

        QuizAttempt savedAttempt = attemptRepository.save(attempt);

        double percentage = quiz.getTotalMarks() == 0
                ? 0.0
                : (score * 100.0) / quiz.getTotalMarks();

        return new QuizResultResponse(
                savedAttempt.getId(),
                quiz.getId(),
                quiz.getTitle(),
                score,
                quiz.getTotalMarks(),
                quiz.getPassingMarks(),
                Math.round(percentage * 100.0) / 100.0,
                savedAttempt.getPassed(),
                savedAttempt.getStatus().name(),
                savedAttempt.getStartedAt(),
                savedAttempt.getSubmittedAt(),
                results
        );
    }

    @Transactional(readOnly = true)
public List<QuizAttemptHistoryResponse> getStudentAttemptHistory(
        Long studentId) {

    return attemptRepository
            .findByStudentIdOrderByStartedAtDesc(studentId)
            .stream()
            .map(QuizAttemptHistoryResponse::from)
            .toList();
}

@Transactional(readOnly = true)
public List<QuizAttemptHistoryResponse> getQuizAttemptHistory(
        Long quizId,
        Long studentId) {

    Quiz quiz = quizRepository.findById(quizId)
            .orElseThrow(() -> new RuntimeException("Quiz not found"));

    checkEnrollment(quiz, studentId);

    return attemptRepository
            .findByStudentIdAndQuizIdOrderByStartedAtDesc(
                    studentId, quizId)
            .stream()
            .map(QuizAttemptHistoryResponse::from)
            .toList();
}


@Transactional(readOnly = true)
public QuizResultResponse getAttemptResult(
        Long attemptId,
        Long studentId) {

    QuizAttempt attempt = attemptRepository
            .findByIdAndStudentId(attemptId, studentId)
            .orElseThrow(() -> new RuntimeException(
                    "Quiz attempt not found"
            ));

    if (attempt.getStatus() == QuizAttempt.AttemptStatus.IN_PROGRESS) {
        throw new IllegalStateException(
                "This quiz attempt has not been completed"
        );
    }

    Quiz quiz = attempt.getQuiz();

    List<QuizAnswer> answers =
            answerRepository.findByAttemptId(attemptId);

    List<QuizResultResponse.QuestionResult> results =
            answers.stream()
                    .sorted(Comparator.comparing(
                            answer -> answer.getQuestion().getQuestionOrder()
                    ))
                    .map(answer -> {

                        QuizQuestion question = answer.getQuestion();

                        QuizOption correctOption = question.getOptions()
                                .stream()
                                .filter(QuizOption::isCorrect)
                                .findFirst()
                                .orElseThrow(() -> new IllegalStateException(
                                        "Quiz question has no correct answer"
                                ));

                        QuizOption selectedOption =
                                answer.getSelectedOption();

                        return new QuizResultResponse.QuestionResult(
                                question.getId(),
                                question.getQuestionText(),
                                selectedOption == null
                                        ? null : selectedOption.getId(),
                                correctOption.getId(),
                                correctOption.getOptionLabel(),
                                correctOption.getOptionText(),
                                question.getExplanation(),
                                Boolean.TRUE.equals(answer.getCorrect()),
                                answer.getMarksAwarded(),
                                question.getMarks()
                        );
                    })
                    .toList();

    int score = attempt.getScore();
    int totalMarks = attempt.getTotalMarks();

    double percentage = totalMarks == 0
            ? 0.0
            : Math.round(score * 10000.0 / totalMarks) / 100.0;

    return new QuizResultResponse(
            attempt.getId(),
            quiz.getId(),
            quiz.getTitle(),
            score,
            totalMarks,
            quiz.getPassingMarks(),
            percentage,
            Boolean.TRUE.equals(attempt.getPassed()),
            attempt.getStatus().name(),
            attempt.getStartedAt(),
            attempt.getSubmittedAt(),
            results
    );
}


    private void checkEnrollment(Quiz quiz, Long studentId) {

        Long courseId = quiz.getModule().getCourse().getId();

        if (!enrollmentRepository.existsByStudentIdAndCourseId(
                studentId, courseId)) {
            throw new AccessDeniedException(
                    "You must enroll in this course before attempting the quiz"
            );
        }
    }

    private QuizAttemptStartResponse buildStartResponse(
            Quiz quiz, QuizAttempt attempt) {

        LocalDateTime expiresAt = attempt.getStartedAt()
                .plusMinutes(quiz.getDurationMinutes());

        return new QuizAttemptStartResponse(
                attempt.getId(),
                quiz.getId(),
                quiz.getTitle(),
                attempt.getStartedAt(),
                expiresAt,
                quiz.getDurationMinutes(),
                QuizResponse.from(quiz)
        );
    }
}
