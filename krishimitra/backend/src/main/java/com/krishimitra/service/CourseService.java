
package com.krishimitra.service;

import com.krishimitra.entity.Course;
import com.krishimitra.repository.CourseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CourseService {

    private final CourseRepository courseRepository;

    public Course createCourse(Course course) {
        validateCourse(course);

        course.setId(null);
        course.setPublished(false);

        return courseRepository.save(course);
    }

    public Course updateCourse(Long id, Course updatedCourse) {
        Course course = getCourseById(id);

        validateCourse(updatedCourse);

        course.setTitle(updatedCourse.getTitle());
        course.setDescription(updatedCourse.getDescription());
        course.setCategory(updatedCourse.getCategory());
        course.setDifficulty(updatedCourse.getDifficulty());
        course.setThumbnailUrl(updatedCourse.getThumbnailUrl());
        course.setInstructorName(updatedCourse.getInstructorName());
        course.setDurationHours(updatedCourse.getDurationHours());

        return courseRepository.save(course);
    }

    public Course publishCourse(Long id, boolean published) {
        Course course = getCourseById(id);
        course.setPublished(published);
        return courseRepository.save(course);
    }

    public List<Course> getPublishedCourses() {
        return courseRepository.findByPublishedTrueOrderByCreatedAtDesc();
    }

    public List<Course> getCoursesByCategory(String category) {
        return courseRepository.findByCategoryIgnoreCaseAndPublishedTrue(category);
    }

    public List<Course> getAllCourses() {
        return courseRepository.findAll();
    }

    public Course getCourseById(Long id) {
        return courseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Course not found"));
    }

    public void deleteCourse(Long id) {
        Course course = getCourseById(id);

        if (course.isPublished()) {
            throw new IllegalStateException(
                    "Unpublish the course before deleting it"
            );
        }

        courseRepository.delete(course);
    }

    private void validateCourse(Course course) {
        if (course.getTitle() == null || course.getTitle().isBlank()) {
            throw new IllegalArgumentException("Course title is required");
        }

        if (course.getCategory() == null || course.getCategory().isBlank()) {
            throw new IllegalArgumentException("Course category is required");
        }

        if (course.getDifficulty() == null ||
                !List.of("BEGINNER", "INTERMEDIATE", "ADVANCED")
                        .contains(course.getDifficulty().toUpperCase())) {
            throw new IllegalArgumentException("Invalid course difficulty");
        }

        if (course.getDurationHours() != null && course.getDurationHours() < 1) {
            throw new IllegalArgumentException("Course duration must be at least one hour");
        }
    }
}
