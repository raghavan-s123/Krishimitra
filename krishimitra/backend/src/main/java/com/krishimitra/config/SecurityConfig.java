
package com.krishimitra.config;

import com.krishimitra.security.JwtAuthFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(sm ->
                sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth

                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/uploads/**").permitAll()
                .requestMatchers("/api/schemes/**").permitAll()
                .requestMatchers("/api/market/**").permitAll()

                // Expert endpoints
                .requestMatchers(
                    "/api/expert/pending",
                    "/api/expert/assigned",
                    "/api/expert/performance",
                    "/api/expert/*/accept",
                    "/api/expert/*/close"
                ).hasRole("EXPERT")

                .requestMatchers(
                    "/api/expert/ask",
                    "/api/expert/my-queries",
                    "/api/expert/*/rating"
                ).hasRole("FARMER")

                // Course browsing
                .requestMatchers(HttpMethod.GET,
                    "/api/lms/courses",
                    "/api/lms/courses/*",
                    "/api/lms/courses/*/modules"
                ).hasAnyRole("STUDENT", "ADMIN")

                // Lesson access
                // Lesson access
.requestMatchers(HttpMethod.GET,
    "/api/lms/lessons/*",
    "/api/lms/lessons/*/materials"
).hasRole("STUDENT")

// Students and admins can list module lessons
.requestMatchers(HttpMethod.GET,
    "/api/lms/modules/*/lessons"
).hasAnyRole("STUDENT", "ADMIN")

                // Material downloads
                .requestMatchers(HttpMethod.GET,
                    "/api/lms/materials/*/download"
                ).hasRole("STUDENT")

                // Quiz browsing
.requestMatchers(HttpMethod.GET,
    "/api/lms/modules/*/quizzes",
    "/api/lms/quizzes/*"
).hasRole("STUDENT")

// Quiz attempt history and result review
.requestMatchers(HttpMethod.GET,
    "/api/lms/attempts/history",
    "/api/lms/quizzes/*/attempts",
    "/api/lms/attempts/*/result"
).hasRole("STUDENT")

                // Quiz attempts
                .requestMatchers(HttpMethod.POST,
                    "/api/lms/quizzes/*/start",
                    "/api/lms/attempts/*/submit"
                ).hasRole("STUDENT")

                // Admin LMS management
                .requestMatchers("/api/lms/admin/**")
                .hasRole("ADMIN")

                // Student lesson progress
                .requestMatchers(HttpMethod.POST,
                    "/api/lms/lessons/*/complete"
                ).hasRole("STUDENT")

                .requestMatchers(HttpMethod.GET,
                    "/api/lms/courses/*/progress"
                ).hasRole("STUDENT")

                // Student enrollment
                .requestMatchers(HttpMethod.POST,
                    "/api/lms/enroll/**"
                ).hasRole("STUDENT")

                .requestMatchers(HttpMethod.GET,
                    "/api/lms/my-enrollments"
                ).hasRole("STUDENT")

                .anyRequest().authenticated()
            )
            .addFilterBefore(
                jwtAuthFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}
