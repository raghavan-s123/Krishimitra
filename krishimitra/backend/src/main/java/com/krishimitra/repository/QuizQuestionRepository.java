
package com.krishimitra.repository;

import com.krishimitra.entity.QuizQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizQuestionRepository
        extends JpaRepository<QuizQuestion, Long> {

    List<QuizQuestion> findByQuizIdOrderByQuestionOrderAsc(Long quizId);

    boolean existsByQuizIdAndQuestionOrder(
            Long quizId, Integer questionOrder);
}
