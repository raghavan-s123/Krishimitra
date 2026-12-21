
package com.krishimitra.service;

import com.krishimitra.dto.TransactionRequest;
import com.krishimitra.entity.FarmTransaction;
import com.krishimitra.entity.User;
import com.krishimitra.repository.FarmTransactionRepository;
import com.krishimitra.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class FarmTransactionService {

    private final FarmTransactionRepository transactionRepository;
    private final UserRepository userRepository;

    // Verify that the authenticated user is a farmer
    private void verifyFarmer(Long farmerId) {

        User user = userRepository.findById(farmerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));

        if (user.getRole() != User.Role.FARMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only farmers can access farm transactions"
            );
        }
    }

    // Validate transaction details
    private void validateTransaction(TransactionRequest request) {

        if (request == null
                || request.getTransactionType() == null
                || request.getAmount() == null
                || request.getAmount().compareTo(BigDecimal.ZERO) <= 0
                || request.getCategory() == null
                || request.getCategory().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please provide a valid transaction type, amount and category"
            );
        }

        if (request.getCategory().trim().length() > 50) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Category cannot exceed 50 characters"
            );
        }

        if (request.getCropName() != null
                && request.getCropName().length() > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Crop name cannot exceed 100 characters"
            );
        }

        if (request.getDescription() != null
                && request.getDescription().length() > 500) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Description cannot exceed 500 characters"
            );
        }

        if (request.getTransactionDate() != null
                && request.getTransactionDate().isAfter(LocalDate.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Transaction date cannot be in the future"
            );
        }

        String category = request.getCategory().trim().toUpperCase();

        if (!List.of(
                "FERTILIZER",
                "SEEDS",
                "LABOUR",
                "IRRIGATION",
                "PESTICIDE",
                "TRANSPORT",
                "EQUIPMENT",
                "OTHER",
                "CROP_SALE"
        ).contains(category)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid transaction category"
            );
        }

        if (request.getTransactionType()
                == TransactionRequest.TransactionType.INCOME
                && !category.equals("CROP_SALE")
                && !category.equals("OTHER")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid category for income transaction"
            );
        }

        if (request.getTransactionType()
                == TransactionRequest.TransactionType.EXPENSE
                && category.equals("CROP_SALE")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "CROP_SALE cannot be used for an expense"
            );
        }
    }

    // Construct and save a transaction
    private FarmTransaction saveTransaction(
            Long farmerId,
            TransactionRequest request,
            FarmTransaction.InputMethod inputMethod) {

        FarmTransaction transaction = new FarmTransaction();

        transaction.setFarmerId(farmerId);

        transaction.setTransactionType(
                FarmTransaction.TransactionType.valueOf(
                        request.getTransactionType().name()
                )
        );

        transaction.setAmount(request.getAmount());

        transaction.setCategory(
                request.getCategory().trim().toUpperCase()
        );

        transaction.setCropName(
                request.getCropName() == null
                        || request.getCropName().isBlank()
                        ? null
                        : request.getCropName().trim()
        );

        transaction.setDescription(
                request.getDescription() == null
                        ? null
                        : request.getDescription().trim()
        );

        transaction.setTransactionDate(
                request.getTransactionDate() == null
                        ? LocalDate.now()
                        : request.getTransactionDate()
        );

        transaction.setInputMethod(inputMethod);

        return transactionRepository.save(transaction);
    }

    // Save manually entered transaction
    public FarmTransaction createTransaction(
            Long farmerId,
            TransactionRequest request) {

        verifyFarmer(farmerId);
        validateTransaction(request);

        return saveTransaction(
                farmerId,
                request,
                FarmTransaction.InputMethod.MANUAL
        );
    }

    // Save voice transaction after farmer confirmation
    public FarmTransaction createVoiceTransaction(
            Long farmerId,
            TransactionRequest request) {

        verifyFarmer(farmerId);
        validateTransaction(request);

        return saveTransaction(
                farmerId,
                request,
                FarmTransaction.InputMethod.VOICE
        );
    }

    // Get all transactions for one farmer
    public List<FarmTransaction> getTransactions(Long farmerId) {

        verifyFarmer(farmerId);

        return transactionRepository
                .findByFarmerIdOrderByTransactionDateDescCreatedAtDesc(
                        farmerId
                );
    }

    // Delete a transaction only if it belongs to the farmer
    public void deleteTransaction(Long farmerId, Long transactionId) {

        verifyFarmer(farmerId);

        FarmTransaction transaction = transactionRepository
                .findByIdAndFarmerId(transactionId, farmerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Transaction not found"
                ));

        transactionRepository.delete(transaction);
    }

    // Generate financial summary
    public Map<String, Object> getSummary(Long farmerId) {

        verifyFarmer(farmerId);

        BigDecimal totalExpenses =
                transactionRepository.calculateTotal(
                        farmerId,
                        FarmTransaction.TransactionType.EXPENSE
                );

        BigDecimal totalIncome =
                transactionRepository.calculateTotal(
                        farmerId,
                        FarmTransaction.TransactionType.INCOME
                );

        BigDecimal estimatedProfit =
                totalIncome.subtract(totalExpenses);

        Map<String, Object> summary = new LinkedHashMap<>();

        summary.put("totalExpenses", totalExpenses);
        summary.put("totalIncome", totalIncome);
        summary.put("estimatedProfit", estimatedProfit);
        summary.put(
                "transactionCount",
                transactionRepository.countByFarmerId(farmerId)
        );

        return summary;
    }

    // Generate crop-wise expense summary
    public List<Map<String, Object>> getCropWiseExpenses(Long farmerId) {

        verifyFarmer(farmerId);

        List<Object[]> results =
                transactionRepository.findCropWiseExpenses(
                        farmerId,
                        FarmTransaction.TransactionType.EXPENSE
                );

        List<Map<String, Object>> cropExpenses = new ArrayList<>();

        for (Object[] result : results) {

            Map<String, Object> crop = new LinkedHashMap<>();

            crop.put("cropName", result[0]);
            crop.put("totalExpense", result[1]);

            cropExpenses.add(crop);
        }

        return cropExpenses;
    }

    // Get transactions within a date range
    public List<FarmTransaction> getTransactionsByDate(
            Long farmerId,
            LocalDate startDate,
            LocalDate endDate) {

        verifyFarmer(farmerId);

        if (startDate == null
                || endDate == null
                || startDate.isAfter(endDate)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please provide a valid date range"
            );
        }

        return transactionRepository
                .findByFarmerIdAndTransactionDateBetweenOrderByTransactionDateDesc(
                        farmerId,
                        startDate,
                        endDate
                );
    }

    // Calculate financial totals from transactions
    private Map<String, Object> calculateReport(
            List<FarmTransaction> transactions) {

        BigDecimal totalExpenses = BigDecimal.ZERO;
        BigDecimal totalIncome = BigDecimal.ZERO;

        for (FarmTransaction transaction : transactions) {

            if (transaction.getTransactionType()
                    == FarmTransaction.TransactionType.EXPENSE) {

                totalExpenses = totalExpenses.add(
                        transaction.getAmount()
                );

            } else if (transaction.getTransactionType()
                    == FarmTransaction.TransactionType.INCOME) {

                totalIncome = totalIncome.add(
                        transaction.getAmount()
                );
            }
        }

        Map<String, Object> report = new LinkedHashMap<>();

        report.put("totalExpenses", totalExpenses);
        report.put("totalIncome", totalIncome);
        report.put(
                "estimatedProfit",
                totalIncome.subtract(totalExpenses)
        );
        report.put("transactionCount", transactions.size());

        return report;
    }

    // Generate monthly financial report
    public Map<String, Object> getMonthlyReport(
            Long farmerId,
            int year,
            int month) {

        verifyFarmer(farmerId);

        if (year < 1 || year > 9999 || month < 1 || month > 12) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please provide a valid year and month"
            );
        }

        LocalDate startDate = LocalDate.of(year, month, 1);

        LocalDate endDate = startDate.withDayOfMonth(
                startDate.lengthOfMonth()
        );

        List<FarmTransaction> transactions =
                transactionRepository
                        .findByFarmerIdAndTransactionDateBetweenOrderByTransactionDateDesc(
                                farmerId,
                                startDate,
                                endDate
                        );

        Map<String, Object> report = calculateReport(transactions);

        report.put("year", year);
        report.put("month", month);

        return report;
    }

    // Generate yearly financial report with monthly breakdown
    public Map<String, Object> getYearlyReport(
            Long farmerId,
            int year) {

        verifyFarmer(farmerId);

        if (year < 1 || year > 9999) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please provide a valid year"
            );
        }

        LocalDate startDate = LocalDate.of(year, 1, 1);
        LocalDate endDate = LocalDate.of(year, 12, 31);

        List<FarmTransaction> transactions =
                transactionRepository
                        .findByFarmerIdAndTransactionDateBetweenOrderByTransactionDateDesc(
                                farmerId,
                                startDate,
                                endDate
                        );

        Map<String, Object> yearlyReport =
                calculateReport(transactions);

        List<Map<String, Object>> monthlyBreakdown =
                new ArrayList<>();

        for (int month = 1; month <= 12; month++) {

            List<FarmTransaction> monthlyTransactions =
                    new ArrayList<>();

            for (FarmTransaction transaction : transactions) {

                if (transaction.getTransactionDate().getMonthValue()
                        == month) {

                    monthlyTransactions.add(transaction);
                }
            }

            Map<String, Object> monthlyReport =
                    calculateReport(monthlyTransactions);

            monthlyReport.put("month", month);

            monthlyBreakdown.add(monthlyReport);
        }

        yearlyReport.put("year", year);
        yearlyReport.put("monthlyBreakdown", monthlyBreakdown);

        return yearlyReport;
    }
}
