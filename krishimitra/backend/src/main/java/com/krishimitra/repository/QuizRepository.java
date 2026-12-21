
package com.krishimitra.repository;

import com.krishimitra.entity.Quiz;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizRepository extends JpaRepository<Quiz, Long> {

    List<Quiz> findByModuleIdOrderByCreatedAtDesc(Long moduleId);

    List<Quiz> findByModuleIdAndPublishedTrueOrderByCreatedAtDesc(Long moduleId);

    boolean existsByModuleIdAndTitleIgnoreCase(Long moduleId, String title);
}
