
package com.krishimitra.repository;

import com.krishimitra.entity.QuizOption;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizOptionRepository extends JpaRepository<QuizOption, Long> {

    List<QuizOption> findByQuestionId(Long questionId);

    boolean existsByQuestionIdAndOptionLabel(
            Long questionId, String optionLabel);
}
