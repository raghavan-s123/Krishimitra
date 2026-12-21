package com.krishimitra.repository;

import com.krishimitra.entity.Lesson;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LessonRepository extends JpaRepository<Lesson, Long> {

    List<Lesson> findByModuleIdOrderByLessonOrderAsc(Long moduleId);

    boolean existsByModuleIdAndLessonOrder(Long moduleId, Integer lessonOrder);

    long countByModuleCourseId(Long courseId);
}