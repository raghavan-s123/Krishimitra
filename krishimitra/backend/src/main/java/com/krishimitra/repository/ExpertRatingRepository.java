package com.krishimitra.repository;
import com.krishimitra.entity.ExpertRating;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
public interface ExpertRatingRepository extends JpaRepository<ExpertRating, Long> {
    Optional<ExpertRating> findByQueryId(Long queryId);
    List<ExpertRating> findByExpertIdOrderByCreatedAtDesc(Long expertId);
    long countByExpertId(Long expertId);
    @Query("select avg(r.rating) from ExpertRating r where r.expertId = :expertId")
    Double averageRating(@Param("expertId") Long expertId);
}
