package com.medibook.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;

import java.security.Principal;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

import com.medibook.backend.config.MethodSecurityConfig;
import com.medibook.backend.dto.PatientProfileRequest;
import com.medibook.backend.repository.UserRepository;
import com.medibook.backend.service.PatientProfileService;

@SpringJUnitConfig(classes = {
        MethodSecurityConfig.class,
        PatientProfileControllerTest.TestConfig.class
})
class PatientProfileControllerTest {

    @Autowired
    private PatientProfileController controller;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void deniesAuthenticatedNonPatient() {
        authenticate("ROLE_DOCTOR");

        assertThrows(
                AccessDeniedException.class,
                () -> controller.getProfile(principal())
        );
    }

    @Test
    void returnsBadRequestForInvalidProfileData() {
        authenticate("ROLE_PATIENT");

        ResponseEntity<?> response = controller.updateProfile(
                principal(),
                new PatientProfileRequest(
                        "Tên bệnh nhân",
                        "123",
                        "",
                        "",
                        ""
                )
        );

        assertEquals(400, response.getStatusCode().value());
        var error = (PatientProfileController.ErrorResponse)
                response.getBody();
        assertEquals(
                "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.",
                error.message()
        );
    }

    private Principal principal() {
        return () -> "patient@example.com";
    }

    private void authenticate(String authority) {
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "patient@example.com",
                        null,
                        List.of(new SimpleGrantedAuthority(authority))
                )
        );
        SecurityContextHolder.setContext(context);
    }

    @Configuration(proxyBeanMethods = false)
    static class TestConfig {

        @Bean
        UserRepository userRepository() {
            return mock(UserRepository.class);
        }

        @Bean
        PatientProfileService patientProfileService(
                UserRepository repository
        ) {
            return new PatientProfileService(repository);
        }

        @Bean
        PatientProfileController patientProfileController(
                PatientProfileService service
        ) {
            return new PatientProfileController(service);
        }
    }
}
