package com.krishimitra.repository;

import com.krishimitra.entity.LessonProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LessonProgressRepository
        extends JpaRepository<LessonProgress, Long> {

    Optional<LessonProgress> findByStudentIdAndLessonId(
            Long studentId, Long lessonId
    );

    boolean existsByStudentIdAndLessonId(
            Long studentId, Long lessonId
    );

    List<LessonProgress> findByStudentIdAndLessonModuleCourseId(
            Long studentId, Long courseId
    );

    long countByStudentIdAndLessonModuleCourseId(
            Long studentId, Long courseId
    );
}
