package com.krishimitra.repository;

import com.krishimitra.entity.CourseModule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseModuleRepository extends JpaRepository<CourseModule, Long> {

    List<CourseModule> findByCourseIdOrderByModuleOrderAsc(Long courseId);

    boolean existsByCourseIdAndModuleOrder(Long courseId, Integer moduleOrder);
}