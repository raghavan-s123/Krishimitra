
package com.krishimitra.service;

import com.krishimitra.dto.LessonMaterialResponse;
import com.krishimitra.entity.Lesson;
import com.krishimitra.entity.LessonMaterial;
import com.krishimitra.repository.EnrollmentRepository;
import com.krishimitra.repository.LessonMaterialRepository;
import com.krishimitra.repository.LessonRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LessonMaterialService {

    private final LessonMaterialRepository materialRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;

    @Value("${app.lms.upload.dir:storage/lms-materials}")
    private String uploadDirectory;

    private static final long MAX_FILE_SIZE = 20 * 1024 * 1024;

    @Transactional
    public LessonMaterialResponse uploadMaterial(
            Long lessonId,
            String title,
            String description,
            MultipartFile file) throws IOException {

        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new RuntimeException("Lesson not found"));

        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Material title is required");
        }

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a file");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("Maximum file size is 20 MB");
        }

        String originalFilename = file.getOriginalFilename();

        if (originalFilename == null || originalFilename.isBlank()) {
            throw new IllegalArgumentException("Invalid filename");
        }

        String safeFilename = Paths.get(originalFilename)
                .getFileName().toString();

        int lastDot = safeFilename.lastIndexOf('.');

        if (lastDot <= 0 || lastDot == safeFilename.length() - 1) {
            throw new IllegalArgumentException("Invalid file extension");
        }

        String extension = safeFilename.substring(lastDot + 1)
                .toLowerCase();

        String expectedContentType = switch (extension) {
            case "pdf" -> "application/pdf";
            case "docx" ->
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            case "pptx" ->
                    "application/vnd.openxmlformats-officedocument.presentationml.presentation";
            default -> throw new IllegalArgumentException(
                    "Only PDF, DOCX and PPTX files are supported"
            );
        };

        String contentType = file.getContentType();

        if (contentType == null ||
                !contentType.equalsIgnoreCase(expectedContentType)) {
            throw new IllegalArgumentException(
                    "File content type does not match its extension"
            );
        }

        Path directory = Paths.get(uploadDirectory)
                .toAbsolutePath().normalize();

        Files.createDirectories(directory);

        String storageKey = UUID.randomUUID() + "." + extension;
        Path destination = directory.resolve(storageKey).normalize();

        if (!destination.startsWith(directory)) {
            throw new IllegalArgumentException("Invalid storage path");
        }

        Files.copy(file.getInputStream(), destination);

        try {
            LessonMaterial material = new LessonMaterial();
            material.setLesson(lesson);
            material.setTitle(title.trim());
            material.setDescription(description);
            material.setOriginalFilename(safeFilename);
            material.setStorageKey(storageKey);
            material.setContentType(expectedContentType);
            material.setFileSize(file.getSize());

            LessonMaterial saved = materialRepository.save(material);

            return LessonMaterialResponse.from(saved);

        } catch (RuntimeException exception) {
            Files.deleteIfExists(destination);
            throw exception;
        }
    }

    @Transactional(readOnly = true)
public List<LessonMaterialResponse> getMaterialsForAdmin(Long lessonId) {

    if (!lessonRepository.existsById(lessonId)) {
        throw new RuntimeException("Lesson not found");
    }

    return materialRepository
            .findByLessonIdOrderByUploadedAtDesc(lessonId)
            .stream()
            .map(LessonMaterialResponse::from)
            .toList();
}

    @Transactional(readOnly = true)
    public List<LessonMaterialResponse> getMaterialsForStudent(
            Long lessonId, Long studentId) {

        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new RuntimeException("Lesson not found"));

        checkStudentAccess(lesson, studentId);

        return materialRepository
                .findByLessonIdOrderByUploadedAtDesc(lessonId)
                .stream()
                .map(LessonMaterialResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public LessonMaterial getMaterialForStudent(
            Long materialId, Long studentId) {

        LessonMaterial material = materialRepository.findById(materialId)
                .orElseThrow(() -> new RuntimeException("Material not found"));

        checkStudentAccess(material.getLesson(), studentId);

        return material;
    }

    private void checkStudentAccess(Lesson lesson, Long studentId) {

        Long courseId = lesson.getModule().getCourse().getId();

        boolean enrolled = enrollmentRepository
                .existsByStudentIdAndCourseId(studentId, courseId);

        boolean previewAllowed =
                lesson.getModule().getCourse().isPublished()
                && lesson.isPreview();

        if (!enrolled && !previewAllowed) {
            throw new AccessDeniedException(
                    "You must enroll in this course to access its materials"
            );
        }
    }

    @Transactional
    public void deleteMaterial(Long materialId) throws IOException {

        LessonMaterial material = materialRepository.findById(materialId)
                .orElseThrow(() -> new RuntimeException("Material not found"));

        Path directory = Paths.get(uploadDirectory)
                .toAbsolutePath().normalize();

        Path file = directory.resolve(material.getStorageKey()).normalize();

        if (!file.startsWith(directory)) {
            throw new IllegalStateException("Invalid storage path");
        }

        Files.deleteIfExists(file);
        materialRepository.delete(material);
    }

    public Path getMaterialPath(String storageKey) {

        Path directory = Paths.get(uploadDirectory)
                .toAbsolutePath().normalize();

        Path file = directory.resolve(storageKey).normalize();

        if (!file.startsWith(directory)) {
            throw new IllegalArgumentException("Invalid storage path");
        }

        return file;
    }
}
