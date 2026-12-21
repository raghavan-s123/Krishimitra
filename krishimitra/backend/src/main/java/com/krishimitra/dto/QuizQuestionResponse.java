
package com.krishimitra.dto;

import com.krishimitra.entity.QuizQuestion;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class QuizQuestionResponse {

    private Long id;
    private String questionText;
    private Integer marks;
    private Integer questionOrder;
    private List<QuizOptionResponse> options;

    public static QuizQuestionResponse from(QuizQuestion question) {

        List<QuizOptionResponse> options = question.getOptions()
                .stream()
                .map(QuizOptionResponse::from)
                .toList();

        return new QuizQuestionResponse(
                question.getId(),
                question.getQuestionText(),
                question.getMarks(),
                question.getQuestionOrder(),
                options
        );
    }
}
