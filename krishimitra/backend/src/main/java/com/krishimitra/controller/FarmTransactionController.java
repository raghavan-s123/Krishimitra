
package com.krishimitra.controller;

import com.krishimitra.dto.TransactionRequest;
import com.krishimitra.entity.FarmTransaction;
import com.krishimitra.service.FarmTransactionService;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
public class FarmTransactionController {

    private final FarmTransactionService transactionService;

    // Get authenticated farmer ID from JWT filter
    private Long getFarmerId(HttpServletRequest request) {
        Long farmerId = (Long) request.getAttribute("userId");

        if (farmerId == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.UNAUTHORIZED,
                    "User authentication required"
            );
        }

        return farmerId;
    }

    // Create a manual expense or income transaction
    @PostMapping
    public ResponseEntity<FarmTransaction> createTransaction(
            @RequestBody TransactionRequest request,
            HttpServletRequest httpRequest) {

        Long farmerId = getFarmerId(httpRequest);

        FarmTransaction transaction =
                transactionService.createTransaction(farmerId, request);

        return ResponseEntity.ok(transaction);
    }

    // Get all transactions for the authenticated farmer
    @GetMapping
    public ResponseEntity<List<FarmTransaction>> getTransactions(
            HttpServletRequest request) {

        Long farmerId = getFarmerId(request);

        return ResponseEntity.ok(
                transactionService.getTransactions(farmerId)
        );
    }

    // Get financial summary
    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getSummary(
            HttpServletRequest request) {

        Long farmerId = getFarmerId(request);

        return ResponseEntity.ok(
                transactionService.getSummary(farmerId)
        );
    }

    // Get crop-wise expense breakdown
    @GetMapping("/crop-wise")
    public ResponseEntity<List<Map<String, Object>>> getCropWiseExpenses(
            HttpServletRequest request) {

        Long farmerId = getFarmerId(request);

        return ResponseEntity.ok(
                transactionService.getCropWiseExpenses(farmerId)
        );
    }

    // Get transactions within a date range
    @GetMapping("/date-range")
    public ResponseEntity<List<FarmTransaction>> getTransactionsByDate(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate startDate,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate endDate,

            HttpServletRequest request) {

        Long farmerId = getFarmerId(request);

        return ResponseEntity.ok(
                transactionService.getTransactionsByDate(
                        farmerId,
                        startDate,
                        endDate
                )
        );
    }

    // Get monthly financial report
    @GetMapping("/monthly-report")
    public ResponseEntity<Map<String, Object>> getMonthlyReport(
            @RequestParam int year,
            @RequestParam int month,
            HttpServletRequest request) {

        Long farmerId = getFarmerId(request);

        return ResponseEntity.ok(
                transactionService.getMonthlyReport(
                        farmerId,
                        year,
                        month
                )
        );
    }

    // Get yearly financial report
    @GetMapping("/yearly-report")
    public ResponseEntity<Map<String, Object>> getYearlyReport(
            @RequestParam int year,
            HttpServletRequest request) {

        Long farmerId = getFarmerId(request);

        return ResponseEntity.ok(
                transactionService.getYearlyReport(
                        farmerId,
                        year
                )
        );
    }

    // Delete a transaction belonging to the authenticated farmer
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTransaction(
            @PathVariable Long id,
            HttpServletRequest request) {

        Long farmerId = getFarmerId(request);

        transactionService.deleteTransaction(farmerId, id);

        return ResponseEntity.noContent().build();
    }
}
