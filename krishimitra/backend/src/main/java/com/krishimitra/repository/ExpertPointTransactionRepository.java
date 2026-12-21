package com.krishimitra.repository;
import com.krishimitra.entity.ExpertPointTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
public interface ExpertPointTransactionRepository extends JpaRepository<ExpertPointTransaction, Long> {
    @Query("select coalesce(sum(t.points), 0) from ExpertPointTransaction t where t.expertId = :expertId")
    long totalPoints(@Param("expertId") Long expertId);
}
