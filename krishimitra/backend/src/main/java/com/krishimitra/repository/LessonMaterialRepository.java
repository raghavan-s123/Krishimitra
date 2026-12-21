package com.krishimitra.repository;

import com.krishimitra.entity.LessonMaterial;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LessonMaterialRepository extends JpaRepository<LessonMaterial, Long> {

    List<LessonMaterial> findByLessonIdOrderByUploadedAtDesc(Long lessonId);

    Optional<LessonMaterial> findByStorageKey(String storageKey);
}