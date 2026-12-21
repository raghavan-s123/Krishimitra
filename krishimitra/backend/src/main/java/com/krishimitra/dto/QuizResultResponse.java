
package com.krishimitra.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@AllArgsConstructor
public class QuizResultResponse {

    private Long attemptId;
    private Long quizId;
    private String quizTitle;

    private Integer score;
    private Integer totalMarks;
    private Integer passingMarks;

    private Double percentage;
    private boolean passed;

    private String status;

    private LocalDateTime startedAt;
    private LocalDateTime submittedAt;

    private List<QuestionResult> questionResults;

    @Getter
    @AllArgsConstructor
    public static class QuestionResult {

        private Long questionId;
        private String questionText;

        private Long selectedOptionId;
        private Long correctOptionId;

        private String correctOptionLabel;
        private String correctOptionText;

        private String explanation;

        private boolean correct;

        private Integer marksAwarded;
        private Integer maximumMarks;
    }
}
