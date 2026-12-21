
package com.krishimitra.repository;

import com.krishimitra.entity.FarmTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface FarmTransactionRepository
        extends JpaRepository<FarmTransaction, Long> {

    // Get all transactions belonging to a farmer
    List<FarmTransaction> findByFarmerIdOrderByTransactionDateDescCreatedAtDesc(
            Long farmerId
    );

    // Find a transaction belonging to a specific farmer
    Optional<FarmTransaction> findByIdAndFarmerId(
            Long id,
            Long farmerId
    );

    // Get transactions by farmer and type
    List<FarmTransaction> findByFarmerIdAndTransactionTypeOrderByTransactionDateDesc(
            Long farmerId,
            FarmTransaction.TransactionType transactionType
    );

    // Calculate total expenses or income
    @Query("""
        SELECT COALESCE(SUM(t.amount), 0)
        FROM FarmTransaction t
        WHERE t.farmerId = :farmerId
        AND t.transactionType = :type
    """)
    BigDecimal calculateTotal(
            @Param("farmerId") Long farmerId,
            @Param("type") FarmTransaction.TransactionType type
    );

    // Calculate crop-wise expenses
    @Query("""
        SELECT t.cropName, SUM(t.amount)
        FROM FarmTransaction t
        WHERE t.farmerId = :farmerId
        AND t.transactionType = :type
        AND t.cropName IS NOT NULL
        GROUP BY t.cropName
        ORDER BY SUM(t.amount) DESC
    """)
    List<Object[]> findCropWiseExpenses(
            @Param("farmerId") Long farmerId,
            @Param("type") FarmTransaction.TransactionType type
    );

    // Get transactions within a date range
    List<FarmTransaction> findByFarmerIdAndTransactionDateBetweenOrderByTransactionDateDesc(
            Long farmerId,
            LocalDate startDate,
            LocalDate endDate
    );

    // Count transactions belonging to a farmer
    long countByFarmerId(Long farmerId);
}
