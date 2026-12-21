
package com.krishimitra.repository;

import com.krishimitra.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {

    List<Course> findByPublishedTrueOrderByCreatedAtDesc();

    List<Course> findByCategoryIgnoreCaseAndPublishedTrue(String category);

    List<Course> findByPublished(boolean published);
}
