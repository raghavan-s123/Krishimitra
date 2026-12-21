package com.krishimitra.dto;

import com.krishimitra.entity.CourseModule;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class CourseModuleResponse {

    private Long id;
    private Long courseId;
    private String title;
    private String description;
    private Integer moduleOrder;
    private LocalDateTime createdAt;

    public static CourseModuleResponse from(CourseModule module) {
        return new CourseModuleResponse(
                module.getId(),
                module.getCourse().getId(),
                module.getTitle(),
                module.getDescription(),
                module.getModuleOrder(),
                module.getCreatedAt()
        );
    }
}