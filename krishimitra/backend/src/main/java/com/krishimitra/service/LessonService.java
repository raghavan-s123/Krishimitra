
package com.krishimitra.service;

import com.krishimitra.dto.LessonResponse;
import com.krishimitra.entity.CourseModule;
import com.krishimitra.entity.Lesson;
import com.krishimitra.repository.CourseModuleRepository;
import com.krishimitra.repository.LessonRepository;
import com.krishimitra.repository.EnrollmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class LessonService {

    private final LessonRepository lessonRepository;
    private final CourseModuleRepository moduleRepository;
    private final EnrollmentRepository enrollmentRepository;

    @Transactional
    public LessonResponse createLesson(Long moduleId, Lesson lesson) {

        CourseModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new RuntimeException("Module not found"));

        validateLesson(lesson);

        if (lessonRepository.existsByModuleIdAndLessonOrder(
                moduleId, lesson.getLessonOrder())) {
            throw new IllegalStateException("This lesson order is already used");
        }

        lesson.setId(null);
        lesson.setModule(module);

        Lesson savedLesson = lessonRepository.save(lesson);

        return LessonResponse.from(savedLesson);
    }

    @Transactional(readOnly = true)
    public List<Lesson> getLessons(Long moduleId) {

        if (!moduleRepository.existsById(moduleId)) {
            throw new RuntimeException("Module not found");
        }

        return lessonRepository.findByModuleIdOrderByLessonOrderAsc(moduleId);
    }

    @Transactional
    public LessonResponse updateLesson(Long lessonId, Lesson updatedLesson) {

        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new RuntimeException("Lesson not found"));

        validateLesson(updatedLesson);

        Integer newOrder = updatedLesson.getLessonOrder();
        Long moduleId = lesson.getModule().getId();

        if (!newOrder.equals(lesson.getLessonOrder()) &&
                lessonRepository.existsByModuleIdAndLessonOrder(moduleId, newOrder)) {
            throw new IllegalStateException("This lesson order is already used");
        }

        lesson.setTitle(updatedLesson.getTitle());
        lesson.setDescription(updatedLesson.getDescription());
        lesson.setLessonType(updatedLesson.getLessonType());
        lesson.setContent(updatedLesson.getContent());
        lesson.setVideoUrl(updatedLesson.getVideoUrl());
        lesson.setLessonOrder(newOrder);
        lesson.setDurationMinutes(updatedLesson.getDurationMinutes());
        lesson.setPreview(updatedLesson.isPreview());

        Lesson savedLesson = lessonRepository.save(lesson);

        return LessonResponse.from(savedLesson);
    }

    @Transactional
    public void deleteLesson(Long lessonId) {

        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new RuntimeException("Lesson not found"));

        lessonRepository.delete(lesson);
    }

    @Transactional(readOnly = true)
    public LessonResponse getLessonForStudent(Long lessonId, Long studentId) {

        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new RuntimeException("Lesson not found"));

        Long courseId = lesson.getModule().getCourse().getId();

        boolean enrolled = enrollmentRepository
                .existsByStudentIdAndCourseId(studentId, courseId);

        boolean previewAllowed =
                lesson.getModule().getCourse().isPublished()
                && lesson.isPreview();

        if (!enrolled && !previewAllowed) {
            throw new AccessDeniedException(
                "You must enroll in this course to access this lesson"
            );
        }

        return LessonResponse.from(lesson);
    }

    private void validateLesson(Lesson lesson) {

        if (lesson.getTitle() == null || lesson.getTitle().isBlank()) {
            throw new IllegalArgumentException("Lesson title is required");
        }

        if (lesson.getLessonType() == null) {
            throw new IllegalArgumentException("Lesson type is required");
        }

        if (lesson.getLessonOrder() == null || lesson.getLessonOrder() < 1) {
            throw new IllegalArgumentException("Lesson order must be at least 1");
        }

        if (lesson.getDurationMinutes() != null &&
                lesson.getDurationMinutes() < 1) {
            throw new IllegalArgumentException("Duration must be at least one minute");
        }

        if (lesson.getLessonType() == Lesson.LessonType.TEXT &&
                (lesson.getContent() == null || lesson.getContent().isBlank())) {
            throw new IllegalArgumentException("Text lesson content is required");
        }

        if (lesson.getLessonType() == Lesson.LessonType.VIDEO &&
                (lesson.getVideoUrl() == null || lesson.getVideoUrl().isBlank())) {
            throw new IllegalArgumentException("Video URL is required");
        }
    }
}
