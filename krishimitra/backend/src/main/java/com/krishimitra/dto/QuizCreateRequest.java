
package com.krishimitra.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class QuizCreateRequest {

    private String title;

    private String description;

    private Integer durationMinutes;

    private Integer passingMarks;

    private List<QuestionRequest> questions;

    @Getter
    @Setter
    @NoArgsConstructor
    public static class QuestionRequest {

        private String questionText;

        private String explanation;

        private Integer marks;

        private Integer questionOrder;

        private List<OptionRequest> options;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    public static class OptionRequest {

        private String optionLabel;

        private String optionText;

        private boolean correct;
    }
}
