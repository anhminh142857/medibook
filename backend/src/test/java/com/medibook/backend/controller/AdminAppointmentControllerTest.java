package com.medibook.backend.controller;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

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
import com.medibook.backend.dto.AdminAppointmentPageResponse;
import com.medibook.backend.service.AdminAppointmentQueryService;
import com.medibook.backend.service.DoctorAppointmentService;

@SpringJUnitConfig(classes = {
        MethodSecurityConfig.class,
        AdminAppointmentControllerTest.TestConfig.class
})
class AdminAppointmentControllerTest {

    @Autowired
    private AdminAppointmentController controller;
    @Autowired
    private AdminAppointmentQueryService adminAppointmentQueryService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void deniesPatientCallingAdminConfirmationEndpoint() {
        authenticate("ROLE_PATIENT");

        assertThrows(
                AccessDeniedException.class,
                () -> controller.confirmAppointment(
                        9L,
                        () -> "patient@example.com"
                )
        );
    }

    @Test
    void deniesPatientListingAdminAppointments() {
        authenticate("ROLE_PATIENT");

        assertThrows(
                AccessDeniedException.class,
                () -> controller.getAppointments(
                        0,
                        20,
                        null,
                        null,
                        null,
                        null,
                        null
                )
        );
    }

    @Test
    void deniesDoctorListingAdminAppointments() {
        authenticate("ROLE_DOCTOR");

        assertThrows(
                AccessDeniedException.class,
                () -> controller.getAppointments(
                        0,
                        20,
                        null,
                        null,
                        null,
                        null,
                        null
                )
        );
    }

    @Test
    void allowsAdminToListAppointments() {
        authenticate("ROLE_ADMIN");
        when(adminAppointmentQueryService.getAppointments(
                0,
                20,
                null,
                null,
                null,
                null,
                null
        )).thenReturn(new AdminAppointmentPageResponse(
                List.of(),
                0,
                20,
                0,
                0
        ));

        var response = controller.getAppointments(
                0,
                20,
                null,
                null,
                null,
                null,
                null
        );

        org.junit.jupiter.api.Assertions.assertEquals(
                200,
                response.getStatusCode().value()
        );
    }

    private void authenticate(String authority) {
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "admin-appointment-test",
                        null,
                        List.of(new SimpleGrantedAuthority(authority))
                )
        );
        SecurityContextHolder.setContext(context);
    }

    @Configuration(proxyBeanMethods = false)
    static class TestConfig {

        @Bean
        DoctorAppointmentService doctorAppointmentService() {
            return mock(DoctorAppointmentService.class);
        }

        @Bean
        AdminAppointmentQueryService adminAppointmentQueryService() {
            return mock(AdminAppointmentQueryService.class);
        }

        @Bean
        AdminAppointmentController adminAppointmentController(
                DoctorAppointmentService service,
                AdminAppointmentQueryService adminAppointmentQueryService
        ) {
            return new AdminAppointmentController(
                    service,
                    adminAppointmentQueryService
            );
        }
    }
}
