package com.medibook.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;

import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

import com.medibook.backend.config.MethodSecurityConfig;
import com.medibook.backend.service.AdminDashboardSummaryService;

@SpringJUnitConfig(classes = {
        MethodSecurityConfig.class,
        AdminDashboardSummaryControllerTest.TestConfig.class
})
class AdminDashboardSummaryControllerTest {

    @Autowired
    private AdminDashboardSummaryController controller;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void deniesAuthenticatedNonAdmin() {
        authenticate("ROLE_DOCTOR");

        assertThrows(
                AccessDeniedException.class,
                () -> controller.getSummary(null, null)
        );
    }

    @Test
    void returnsBadRequestForInvalidDateAndRange() {
        authenticate("ROLE_ADMIN");

        var invalidFormat = controller.getSummary("2026-2-01", null);
        var reversed = controller.getSummary("2026-12-02", "2026-12-01");
        var tooWide = controller.getSummary("2025-11-30", "2026-12-01");

        assertEquals(400, invalidFormat.getStatusCode().value());
        assertEquals(400, reversed.getStatusCode().value());
        assertEquals(400, tooWide.getStatusCode().value());
    }

    private void authenticate(String authority) {
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "dashboard-test",
                        null,
                        List.of(new SimpleGrantedAuthority(authority))
                )
        );
        SecurityContextHolder.setContext(context);
    }

    @Configuration(proxyBeanMethods = false)
    static class TestConfig {

        @Bean
        AdminDashboardSummaryService adminDashboardSummaryService() {
            return mock(AdminDashboardSummaryService.class);
        }

        @Bean
        AdminDashboardSummaryController adminDashboardSummaryController(
                AdminDashboardSummaryService service
        ) {
            return new AdminDashboardSummaryController(service);
        }
    }
}
