
package com.krishimitra.service;

import com.krishimitra.dto.CourseModuleResponse;
import com.krishimitra.entity.Course;
import com.krishimitra.entity.CourseModule;
import com.krishimitra.repository.CourseModuleRepository;
import com.krishimitra.repository.CourseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CourseModuleService {

    private final CourseModuleRepository moduleRepository;
    private final CourseRepository courseRepository;

    @Transactional
    public CourseModuleResponse createModule(Long courseId, CourseModule module) {

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new RuntimeException("Course not found"));

        if (module.getTitle() == null || module.getTitle().isBlank()) {
            throw new IllegalArgumentException("Module title is required");
        }

        if (module.getModuleOrder() == null || module.getModuleOrder() < 1) {
            throw new IllegalArgumentException("Module order must be at least 1");
        }

        if (moduleRepository.existsByCourseIdAndModuleOrder(
                courseId, module.getModuleOrder())) {
            throw new IllegalStateException("This module order is already used");
        }

        module.setId(null);
        module.setCourse(course);

        CourseModule savedModule = moduleRepository.save(module);

        return CourseModuleResponse.from(savedModule);
    }

    @Transactional(readOnly = true)
    public List<CourseModuleResponse> getModules(Long courseId) {

        if (!courseRepository.existsById(courseId)) {
            throw new RuntimeException("Course not found");
        }

        return moduleRepository
                .findByCourseIdOrderByModuleOrderAsc(courseId)
                .stream()
                .map(CourseModuleResponse::from)
                .toList();
    }

    @Transactional
    public CourseModuleResponse updateModule(Long moduleId, CourseModule updatedModule) {

        CourseModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new RuntimeException("Module not found"));

        if (updatedModule.getTitle() == null ||
                updatedModule.getTitle().isBlank()) {
            throw new IllegalArgumentException("Module title is required");
        }

        Integer newOrder = updatedModule.getModuleOrder();

        if (newOrder == null || newOrder < 1) {
            throw new IllegalArgumentException("Module order must be at least 1");
        }

        if (!newOrder.equals(module.getModuleOrder()) &&
                moduleRepository.existsByCourseIdAndModuleOrder(
                        module.getCourse().getId(), newOrder)) {
            throw new IllegalStateException("This module order is already used");
        }

        module.setTitle(updatedModule.getTitle());
        module.setDescription(updatedModule.getDescription());
        module.setModuleOrder(newOrder);

        CourseModule savedModule = moduleRepository.save(module);

        return CourseModuleResponse.from(savedModule);
    }

    @Transactional
    public void deleteModule(Long moduleId) {

        CourseModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new RuntimeException("Module not found"));

        moduleRepository.delete(module);
    }
}
