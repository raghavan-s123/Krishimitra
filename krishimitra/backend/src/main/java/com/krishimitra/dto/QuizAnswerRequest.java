
package com.krishimitra.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class QuizAnswerRequest {

    private List<AnswerItem> answers;

    @Getter
    @Setter
    @NoArgsConstructor
    public static class AnswerItem {

        private Long questionId;

        private Long selectedOptionId;
    }
}
