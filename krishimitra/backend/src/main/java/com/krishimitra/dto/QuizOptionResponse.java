
package com.krishimitra.dto;

import com.krishimitra.entity.QuizOption;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class QuizOptionResponse {

    private Long id;
    private String optionLabel;
    private String optionText;

    public static QuizOptionResponse from(QuizOption option) {
        return new QuizOptionResponse(
                option.getId(),
                option.getOptionLabel(),
                option.getOptionText()
        );
    }
}
