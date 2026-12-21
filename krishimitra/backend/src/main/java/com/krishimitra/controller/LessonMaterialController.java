
package com.krishimitra.controller;

import com.krishimitra.dto.LessonMaterialResponse;
import com.krishimitra.entity.LessonMaterial;
import com.krishimitra.service.LessonMaterialService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@RestController
@RequestMapping("/api/lms")
@RequiredArgsConstructor
public class LessonMaterialController {

    private final LessonMaterialService materialService;

    // ADMIN: Upload material to a lesson
    @PostMapping(
        value = "/admin/lessons/{lessonId}/materials",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<LessonMaterialResponse> uploadMaterial(
            @PathVariable Long lessonId,
            @RequestParam("title") String title,
            @RequestParam(value = "description", required = false)
            String description,
            @RequestParam("file") MultipartFile file) throws IOException {

        LessonMaterialResponse response =
                materialService.uploadMaterial(
                        lessonId, title, description, file
                );

        return ResponseEntity.ok(response);
    }

    // ADMIN: View all materials belonging to a lesson
@GetMapping("/admin/lessons/{lessonId}/materials")
public ResponseEntity<List<LessonMaterialResponse>> getMaterialsForAdmin(
        @PathVariable Long lessonId) {

    return ResponseEntity.ok(
            materialService.getMaterialsForAdmin(lessonId)
    );
}

    // STUDENT: View materials belonging to an accessible lesson
    @GetMapping("/lessons/{lessonId}/materials")
    public ResponseEntity<List<LessonMaterialResponse>> getMaterials(
            @PathVariable Long lessonId,
            HttpServletRequest request) {

        Long studentId = (Long) request.getAttribute("userId");

        return ResponseEntity.ok(
                materialService.getMaterialsForStudent(
                        lessonId, studentId
                )
        );
    }

    // STUDENT: Download an accessible lesson material
    @GetMapping("/materials/{materialId}/download")
    public ResponseEntity<Resource> downloadMaterial(
            @PathVariable Long materialId,
            HttpServletRequest request) throws IOException {

        Long studentId = (Long) request.getAttribute("userId");

        LessonMaterial material =
                materialService.getMaterialForStudent(
                        materialId, studentId
                );

        Path filePath = materialService.getMaterialPath(
                material.getStorageKey()
        );

        if (!Files.exists(filePath) || !Files.isRegularFile(filePath)) {
            return ResponseEntity.notFound().build();
        }

        Resource resource = new FileSystemResource(filePath);

        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(material.getOriginalFilename())
                .build();

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(
                        material.getContentType()
                ))
                .contentLength(Files.size(filePath))
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        disposition.toString()
                )
                .body(resource);
    }

    // ADMIN: Delete a material
    @DeleteMapping("/admin/materials/{materialId}")
    public ResponseEntity<Void> deleteMaterial(
            @PathVariable Long materialId) throws IOException {

        materialService.deleteMaterial(materialId);

        return ResponseEntity.noContent().build();
    }
}
