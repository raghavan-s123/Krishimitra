
package com.krishimitra.controller;

import com.krishimitra.dto.QuizAnswerRequest;
import com.krishimitra.dto.QuizAttemptStartResponse;
import com.krishimitra.dto.QuizCreateRequest;
import com.krishimitra.dto.QuizResponse;
import com.krishimitra.dto.QuizResultResponse;
import com.krishimitra.service.QuizAttemptService;
import com.krishimitra.service.QuizService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import com.krishimitra.dto.QuizAttemptHistoryResponse;

@RestController
@RequestMapping("/api/lms")
@RequiredArgsConstructor
public class QuizController {

    private final QuizService quizService;
    private final QuizAttemptService attemptService;

    // ADMIN: Create a quiz
    @PostMapping("/admin/modules/{moduleId}/quizzes")
    public ResponseEntity<QuizResponse> createQuiz(
            @PathVariable Long moduleId,
            @RequestBody QuizCreateRequest request) {

        return ResponseEntity.ok(
                quizService.createQuiz(moduleId, request)
        );
    }

    // ADMIN: Publish or unpublish a quiz
    @PatchMapping("/admin/quizzes/{quizId}/publish")
    public ResponseEntity<QuizResponse> publishQuiz(
            @PathVariable Long quizId,
            @RequestBody Map<String, Boolean> body) {

        Boolean published = body.get("published");

        if (published == null) {
            return ResponseEntity.badRequest().build();
        }

        return ResponseEntity.ok(
                quizService.publishQuiz(quizId, published)
        );
    }

    // ADMIN: View all quizzes in a module, including drafts
@GetMapping("/admin/modules/{moduleId}/quizzes")
public ResponseEntity<List<QuizResponse>> getQuizzesForAdmin(
        @PathVariable Long moduleId) {

    return ResponseEntity.ok(
            quizService.getQuizzesForAdmin(moduleId)
    );
}

    // STUDENT: View published quizzes in a module
    @GetMapping("/modules/{moduleId}/quizzes")
    public ResponseEntity<List<QuizResponse>> getQuizzes(
            @PathVariable Long moduleId,
            HttpServletRequest request) {

        Long studentId = (Long) request.getAttribute("userId");

        return ResponseEntity.ok(
                quizService.getPublishedQuizzes(moduleId, studentId)
        );
    }

    // STUDENT: View a particular published quiz
    @GetMapping("/quizzes/{quizId}")
    public ResponseEntity<QuizResponse> getQuiz(
            @PathVariable Long quizId,
            HttpServletRequest request) {

        Long studentId = (Long) request.getAttribute("userId");

        return ResponseEntity.ok(
                quizService.getPublishedQuiz(quizId, studentId)
        );
    }

    // STUDENT: Start or resume a quiz attempt
    @PostMapping("/quizzes/{quizId}/start")
    public ResponseEntity<QuizAttemptStartResponse> startAttempt(
            @PathVariable Long quizId,
            HttpServletRequest request) {

        Long studentId = (Long) request.getAttribute("userId");

        return ResponseEntity.ok(
                attemptService.startAttempt(quizId, studentId)
        );
    }

    // STUDENT: Submit quiz answers
    @PostMapping("/attempts/{attemptId}/submit")
    public ResponseEntity<QuizResultResponse> submitAttempt(
            @PathVariable Long attemptId,
            @RequestBody QuizAnswerRequest answerRequest,
            HttpServletRequest request) {

        Long studentId = (Long) request.getAttribute("userId");

        return ResponseEntity.ok(
                attemptService.submitAttempt(
                        attemptId, studentId, answerRequest
                )
        );
    }

    // STUDENT: View all quiz attempts
@GetMapping("/attempts/history")
public ResponseEntity<List<QuizAttemptHistoryResponse>> getStudentAttemptHistory(
        HttpServletRequest request) {

    Long studentId = (Long) request.getAttribute("userId");

    return ResponseEntity.ok(
            attemptService.getStudentAttemptHistory(studentId)
    );
}

// STUDENT: View attempts for a particular quiz
@GetMapping("/quizzes/{quizId}/attempts")
public ResponseEntity<List<QuizAttemptHistoryResponse>> getQuizAttemptHistory(
        @PathVariable Long quizId,
        HttpServletRequest request) {

    Long studentId = (Long) request.getAttribute("userId");

    return ResponseEntity.ok(
            attemptService.getQuizAttemptHistory(quizId, studentId)
    );
        }

        // STUDENT: Review a previous quiz attempt
@GetMapping("/attempts/{attemptId}/result")
public ResponseEntity<QuizResultResponse> getAttemptResult(
        @PathVariable Long attemptId,
        HttpServletRequest request) {

    Long studentId = (Long) request.getAttribute("userId");

    return ResponseEntity.ok(
            attemptService.getAttemptResult(attemptId, studentId)
    );
}
}
