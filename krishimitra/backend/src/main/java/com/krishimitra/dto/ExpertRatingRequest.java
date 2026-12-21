package com.krishimitra.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class ExpertRatingRequest {
    @Min(1) @Max(5)
    private int rating;
    @Size(max = 1500)
    private String comment;
}
