
package com.krishimitra.repository;

import com.krishimitra.entity.QuizAnswer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuizAnswerRepository extends JpaRepository<QuizAnswer, Long> {

    List<QuizAnswer> findByAttemptId(Long attemptId);

    Optional<QuizAnswer> findByAttemptIdAndQuestionId(
            Long attemptId, Long questionId);

    boolean existsByAttemptIdAndQuestionId(
            Long attemptId, Long questionId);
}
