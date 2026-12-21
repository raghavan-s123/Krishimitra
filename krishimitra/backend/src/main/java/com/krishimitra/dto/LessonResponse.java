package com.krishimitra.dto;

import com.krishimitra.entity.Lesson;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class LessonResponse {

    private Long id;
    private Long moduleId;
    private String title;
    private String description;
    private String lessonType;
    private String content;
    private String videoUrl;
    private Integer lessonOrder;
    private Integer durationMinutes;
    private boolean preview;

    public static LessonResponse from(Lesson lesson) {
        return new LessonResponse(
                lesson.getId(),
                lesson.getModule().getId(),
                lesson.getTitle(),
                lesson.getDescription(),
                lesson.getLessonType().name(),
                lesson.getContent(),
                lesson.getVideoUrl(),
                lesson.getLessonOrder(),
                lesson.getDurationMinutes(),
                lesson.isPreview()
        );
    }
}