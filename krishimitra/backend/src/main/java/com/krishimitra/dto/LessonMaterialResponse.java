package com.krishimitra.dto;

import com.krishimitra.entity.LessonMaterial;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class LessonMaterialResponse {

    private Long id;
    private Long lessonId;
    private String title;
    private String description;
    private String originalFilename;
    private String contentType;
    private Long fileSize;
    private LocalDateTime uploadedAt;

    public static LessonMaterialResponse from(LessonMaterial material) {
        return new LessonMaterialResponse(
                material.getId(),
                material.getLesson().getId(),
                material.getTitle(),
                material.getDescription(),
                material.getOriginalFilename(),
                material.getContentType(),
                material.getFileSize(),
                material.getUploadedAt()
        );
    }
}