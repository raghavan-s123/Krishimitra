package com.krishimitra.controller;

import com.krishimitra.service.LessonProgressService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/lms")
@RequiredArgsConstructor
public class LessonProgressController {

    private final LessonProgressService progressService;

    @PostMapping("/lessons/{lessonId}/complete")
    public ResponseEntity<Void> completeLesson(
            @PathVariable Long lessonId,
            HttpServletRequest request) {

        Long studentId = (Long) request.getAttribute("userId");

        progressService.completeLesson(studentId, lessonId);

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/courses/{courseId}/progress")
    public ResponseEntity<List<Long>> getCourseProgress(
            @PathVariable Long courseId,
            HttpServletRequest request) {

        Long studentId = (Long) request.getAttribute("userId");

        return ResponseEntity.ok(
                progressService.getCompletedLessonIds(studentId, courseId)
        );
    }
}
