
package com.krishimitra.controller;

import com.krishimitra.entity.Course;
import com.krishimitra.service.CourseService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/lms")
@RequiredArgsConstructor
public class CourseController {

    private final CourseService courseService;

    // Student: browse published courses
    @GetMapping("/courses")
    public ResponseEntity<List<Course>> getPublishedCourses(
            @RequestParam(required = false) String category) {

        if (category != null && !category.isBlank()) {
            return ResponseEntity.ok(
                    courseService.getCoursesByCategory(category)
            );
        }

        return ResponseEntity.ok(courseService.getPublishedCourses());
    }

    // Student: view course details
    @GetMapping("/courses/{id}")
    public ResponseEntity<Course> getCourse(@PathVariable Long id) {
        Course course = courseService.getCourseById(id);

        if (!course.isPublished()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(course);
    }

    // Admin: view all courses
    @GetMapping("/admin/courses")
    public ResponseEntity<List<Course>> getAllCourses() {
        return ResponseEntity.ok(courseService.getAllCourses());
    }

    // Admin: create course
    @PostMapping("/admin/courses")
    public ResponseEntity<Course> createCourse(@RequestBody Course course) {
        return ResponseEntity.ok(courseService.createCourse(course));
    }

    // Admin: update course
    @PutMapping("/admin/courses/{id}")
    public ResponseEntity<Course> updateCourse(
            @PathVariable Long id,
            @RequestBody Course course) {

        return ResponseEntity.ok(
                courseService.updateCourse(id, course)
        );
    }

    // Admin: publish or unpublish course
    @PatchMapping("/admin/courses/{id}/publish")
    public ResponseEntity<Course> publishCourse(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body) {

        Boolean published = body.get("published");

        if (published == null) {
            return ResponseEntity.badRequest().build();
        }

        return ResponseEntity.ok(
                courseService.publishCourse(id, published)
        );
    }

    // Admin: delete unpublished course
    @DeleteMapping("/admin/courses/{id}")
    public ResponseEntity<Void> deleteCourse(@PathVariable Long id) {
        courseService.deleteCourse(id);
        return ResponseEntity.noContent().build();
    }
}
