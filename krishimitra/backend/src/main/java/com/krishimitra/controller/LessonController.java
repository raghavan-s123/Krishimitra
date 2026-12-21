
package com.krishimitra.controller;

import com.krishimitra.dto.LessonResponse;
import com.krishimitra.entity.Lesson;
import com.krishimitra.service.LessonService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/lms")
@RequiredArgsConstructor
public class LessonController {

    private final LessonService lessonService;

    @PostMapping("/admin/modules/{moduleId}/lessons")
    public ResponseEntity<LessonResponse> createLesson(
            @PathVariable Long moduleId,
            @RequestBody Lesson lesson) {

        return ResponseEntity.ok(
                lessonService.createLesson(moduleId, lesson)
        );
    }

    @PutMapping("/admin/lessons/{lessonId}")
    public ResponseEntity<LessonResponse> updateLesson(
            @PathVariable Long lessonId,
            @RequestBody Lesson lesson) {

        return ResponseEntity.ok(
                lessonService.updateLesson(lessonId, lesson)
        );
    }

    @DeleteMapping("/admin/lessons/{lessonId}")
    public ResponseEntity<Void> deleteLesson(
            @PathVariable Long lessonId) {

        lessonService.deleteLesson(lessonId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/modules/{moduleId}/lessons")
public ResponseEntity<List<LessonResponse>> getLessons(
        @PathVariable Long moduleId,
        HttpServletRequest request) {

    Long studentId = (Long) request.getAttribute("userId");

    List<LessonResponse> lessons = lessonService.getLessons(moduleId)
            .stream()
            .map(LessonResponse::from)
            .toList();

    return ResponseEntity.ok(lessons);
}

    @GetMapping("/lessons/{lessonId}")
    public ResponseEntity<LessonResponse> getLesson(
            @PathVariable Long lessonId,
            HttpServletRequest request) {

        Long studentId = (Long) request.getAttribute("userId");

        return ResponseEntity.ok(
                lessonService.getLessonForStudent(lessonId, studentId)
        );
    }
}
