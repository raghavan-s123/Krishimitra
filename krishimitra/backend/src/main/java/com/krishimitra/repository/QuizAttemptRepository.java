
package com.krishimitra.repository;

import com.krishimitra.entity.QuizAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {

    List<QuizAttempt> findByStudentIdAndQuizIdOrderByStartedAtDesc(
            Long studentId, Long quizId);

    List<QuizAttempt> findByStudentIdOrderByStartedAtDesc(Long studentId);

    Optional<QuizAttempt> findByIdAndStudentId(
            Long attemptId, Long studentId);

    List<QuizAttempt> findByStudentIdAndQuizIdAndStatus(
            Long studentId,
            Long quizId,
            QuizAttempt.AttemptStatus status);
}
