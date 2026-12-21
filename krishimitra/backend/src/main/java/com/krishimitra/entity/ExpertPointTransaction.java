package com.krishimitra.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity @Table(name = "expert_point_transactions")
@Getter @Setter @NoArgsConstructor
public class ExpertPointTransaction {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "expert_id", nullable = false) private Long expertId;
    @Column(name = "query_id", nullable = false, unique = true) private Long queryId;
    @Column(nullable = false) private int points;
    @Column(nullable = false, length = 120) private String reason;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt = LocalDateTime.now();
}
