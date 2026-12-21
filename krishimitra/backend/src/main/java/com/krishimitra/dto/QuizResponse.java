package com.krishimitra.dto;

import com.krishimitra.entity.Quiz;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class QuizResponse {

    private Long id;
    private Long moduleId;
    private String title;
    private String description;
    private Integer durationMinutes;
    private Integer totalMarks;
    private Integer passingMarks;
    private boolean published;
    private List<QuizQuestionResponse> questions;

    public static QuizResponse from(Quiz quiz) {

        List<QuizQuestionResponse> questions =
                quiz.getQuestions()
                        .stream()
                        .map(QuizQuestionResponse::from)
                        .toList();

        return new QuizResponse(
                quiz.getId(),
                quiz.getModule().getId(),
                quiz.getTitle(),
                quiz.getDescription(),
                quiz.getDurationMinutes(),
                quiz.getTotalMarks(),
                quiz.getPassingMarks(),
                quiz.isPublished(),
                questions
        );
    }
}