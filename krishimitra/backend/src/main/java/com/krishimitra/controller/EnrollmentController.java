package com.krishimitra.controller;

import com.krishimitra.dto.EnrollmentResponse;
import com.krishimitra.service.EnrollmentService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/lms")
@RequiredArgsConstructor
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    @PostMapping("/enroll/{courseId}")
    public ResponseEntity<EnrollmentResponse> enroll(
            @PathVariable Long courseId,
            HttpServletRequest request) {

        Long studentId = (Long) request.getAttribute("userId");

        return ResponseEntity.ok(
                enrollmentService.enrollStudent(studentId, courseId)
        );
    }

    @GetMapping("/my-enrollments")
    public ResponseEntity<List<EnrollmentResponse>> getMyEnrollments(
            HttpServletRequest request) {

        Long studentId = (Long) request.getAttribute("userId");

        return ResponseEntity.ok(
                enrollmentService.getStudentEnrollments(studentId)
        );
    }
}