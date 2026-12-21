
package com.krishimitra.controller;

import com.krishimitra.dto.CourseModuleResponse;
import com.krishimitra.entity.CourseModule;
import com.krishimitra.service.CourseModuleService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/lms")
@RequiredArgsConstructor
public class CourseModuleController {

    private final CourseModuleService moduleService;

    @PostMapping("/admin/courses/{courseId}/modules")
    public ResponseEntity<CourseModuleResponse> createModule(
            @PathVariable Long courseId,
            @RequestBody CourseModule module) {

        return ResponseEntity.ok(
                moduleService.createModule(courseId, module)
        );
    }

    @GetMapping("/courses/{courseId}/modules")
    public ResponseEntity<List<CourseModuleResponse>> getModules(
            @PathVariable Long courseId) {

        return ResponseEntity.ok(moduleService.getModules(courseId));
    }

    @PutMapping("/admin/modules/{moduleId}")
    public ResponseEntity<CourseModuleResponse> updateModule(
            @PathVariable Long moduleId,
            @RequestBody CourseModule module) {

        return ResponseEntity.ok(
                moduleService.updateModule(moduleId, module)
        );
    }

    @DeleteMapping("/admin/modules/{moduleId}")
    public ResponseEntity<Void> deleteModule(
            @PathVariable Long moduleId) {

        moduleService.deleteModule(moduleId);
        return ResponseEntity.noContent().build();
    }
}
