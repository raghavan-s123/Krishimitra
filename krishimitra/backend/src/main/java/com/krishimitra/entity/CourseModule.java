package com.krishimitra.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "lms_course_modules",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_course_module_order",
            columnNames = {"course_id", "module_order"}
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
public class CourseModule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "module_order", nullable = false)
    private Integer moduleOrder = 1;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}