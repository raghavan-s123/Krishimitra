
package com.krishimitra.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class QuizAttemptStartResponse {

    private Long attemptId;
    private Long quizId;
    private String quizTitle;
    private LocalDateTime startedAt;
    private LocalDateTime expiresAt;
    private Integer durationMinutes;
    private QuizResponse quiz;
}
