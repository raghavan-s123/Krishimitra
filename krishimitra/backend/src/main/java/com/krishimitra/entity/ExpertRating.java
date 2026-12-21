package com.krishimitra.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity @Table(name = "expert_ratings", uniqueConstraints = @UniqueConstraint(name = "uk_rating_query", columnNames = "query_id"))
@Getter @Setter @NoArgsConstructor
public class ExpertRating {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "query_id", nullable = false) private Long queryId;
    @Column(name = "farmer_id", nullable = false) private Long farmerId;
    @Column(name = "expert_id", nullable = false) private Long expertId;
    @Column(nullable = false) private int rating;
    @Column(length = 1500) private String comment;
    @Column(name = "points_awarded", nullable = false) private int pointsAwarded;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt = LocalDateTime.now();
}
