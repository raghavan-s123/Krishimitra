package com.krishimitra.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "lms_lessons",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_module_lesson_order",
            columnNames = {"module_id", "lesson_order"}
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
public class Lesson {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "module_id", nullable = false)
    private CourseModule module;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private LessonType lessonType = LessonType.TEXT;

    @Column(columnDefinition = "LONGTEXT")
    private String content;

    private String videoUrl;

    @Column(name = "lesson_order", nullable = false)
    private Integer lessonOrder = 1;

    private Integer durationMinutes;

    @Column(nullable = false)
    private boolean preview = false;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public enum LessonType {
        TEXT,
        VIDEO
    }
}