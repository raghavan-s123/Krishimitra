
package com.krishimitra.dto;

import com.krishimitra.entity.QuizAttempt;

import java.time.LocalDateTime;

public record QuizAttemptHistoryResponse(
        Long attemptId,
        Long quizId,
        String quizTitle,
        String courseTitle,
        String moduleTitle,
        Integer score,
        Integer totalMarks,
        Double percentage,
        Integer passingMarks,
        Boolean passed,
        String status,
        LocalDateTime startedAt,
        LocalDateTime submittedAt
) {

    public static QuizAttemptHistoryResponse from(
            QuizAttempt attempt) {

        var quiz = attempt.getQuiz();

        int totalMarks = attempt.getTotalMarks() == null
                ? 0 : attempt.getTotalMarks();

        int score = attempt.getScore() == null
                ? 0 : attempt.getScore();

        double percentage = totalMarks == 0
                ? 0.0
                : Math.round(score * 10000.0 / totalMarks) / 100.0;

        return new QuizAttemptHistoryResponse(
                attempt.getId(),
                quiz.getId(),
                quiz.getTitle(),
                quiz.getModule().getCourse().getTitle(),
                quiz.getModule().getTitle(),
                score,
                totalMarks,
                percentage,
                quiz.getPassingMarks(),
                attempt.getPassed(),
                attempt.getStatus().name(),
                attempt.getStartedAt(),
                attempt.getSubmittedAt()
        );
    }
}
