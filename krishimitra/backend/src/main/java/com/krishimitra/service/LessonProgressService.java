package com.krishimitra.service;

import com.krishimitra.entity.*;
import com.krishimitra.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class LessonProgressService {

    private final LessonProgressRepository progressRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;

    @Transactional
    public void completeLesson(Long studentId, Long lessonId) {

        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        if (student.getRole() != User.Role.STUDENT) {
            throw new AccessDeniedException("Only students can complete lessons");
        }

        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new RuntimeException("Lesson not found"));

        Long courseId = lesson.getModule().getCourse().getId();

        Enrollment enrollment = enrollmentRepository
                .findByStudentIdAndCourseId(studentId, courseId)
                .orElseThrow(() -> new AccessDeniedException(
                        "You must enroll in this course to complete lessons"
                ));

        boolean alreadyCompleted = progressRepository
                .existsByStudentIdAndLessonId(studentId, lessonId);

        if (alreadyCompleted) {
            return;
        }

        LessonProgress progress = new LessonProgress();
        progress.setStudent(student);
        progress.setLesson(lesson);

        progressRepository.save(progress);

        long totalLessons = lessonRepository
                .countByModuleCourseId(courseId);

        if (totalLessons == 0) {
            return;
        }

        long completedLessons = progressRepository
                .countByStudentIdAndLessonModuleCourseId(studentId, courseId);

        int percentage = (int) Math.round(
                completedLessons * 100.0 / totalLessons
        );

        enrollment.setProgressPercentage(percentage);

        enrollment.setStatus(
                percentage >= 100
                        ? Enrollment.Status.COMPLETED
                        : Enrollment.Status.ACTIVE
        );

        enrollmentRepository.save(enrollment);
    }

    @Transactional(readOnly = true)
    public List<Long> getCompletedLessonIds(Long studentId, Long courseId) {

        return progressRepository
                .findByStudentIdAndLessonModuleCourseId(studentId, courseId)
                .stream()
                .map(progress -> progress.getLesson().getId())
                .toList();
    }
}
