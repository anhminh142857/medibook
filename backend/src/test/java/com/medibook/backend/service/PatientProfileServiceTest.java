package com.medibook.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.medibook.backend.dto.PatientProfileRequest;
import com.medibook.backend.entity.Role;
import com.medibook.backend.entity.User;
import com.medibook.backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class PatientProfileServiceTest {

    private static final String PATIENT_EMAIL = "patient@example.com";

    @Mock
    private UserRepository userRepository;

    private PatientProfileService service;

    @BeforeEach
    void setUp() {
        service = new PatientProfileService(userRepository);
    }

    @Test
    void updatesProfileWithoutChangingEmailRolesOrPassword() {
        User user = new User();
        user.setFullName("Tên cũ");
        user.setEmail(PATIENT_EMAIL);
        user.setPhone("0912345678");
        user.setPasswordHash("test-password-hash");
        Set<Role> roles = new HashSet<>(Set.of(new Role("ROLE_PATIENT")));
        user.setRoles(roles);
        when(userRepository.findByEmail(PATIENT_EMAIL))
                .thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);

        var response = service.updateProfile(
                PATIENT_EMAIL,
                new PatientProfileRequest(
                        "  Tên mới  ",
                        "0987654321",
                        "1990-05-12",
                        "FEMALE",
                        "  Địa chỉ mới  "
                )
        );

        assertEquals("Tên mới", response.fullName());
        assertEquals(PATIENT_EMAIL, response.email());
        assertEquals("0987654321", response.phone());
        assertEquals(LocalDate.of(1990, 5, 12), response.dateOfBirth());
        assertEquals("FEMALE", response.gender());
        assertEquals("Địa chỉ mới", response.address());
        assertEquals(PATIENT_EMAIL, user.getEmail());
        assertEquals(roles, user.getRoles());
        assertEquals("test-password-hash", user.getPasswordHash());
        verify(userRepository).save(user);
    }

    @Test
    void rejectsInvalidProfileValuesBeforeSaving() {
        LocalDate tomorrow = LocalDate.now(
                ZoneId.of("Asia/Ho_Chi_Minh")
        ).plusDays(1);

        assertThrows(
                IllegalArgumentException.class,
                () -> service.updateProfile(
                        PATIENT_EMAIL,
                        request(" ", "0912345678", "", "", "")
                )
        );
        assertThrows(
                IllegalArgumentException.class,
                () -> service.updateProfile(
                        PATIENT_EMAIL,
                        request("A".repeat(101), "", "", "", "")
                )
        );
        assertThrows(
                IllegalArgumentException.class,
                () -> service.updateProfile(
                        PATIENT_EMAIL,
                        request("Tên", "123", "", "", "")
                )
        );
        assertThrows(
                IllegalArgumentException.class,
                () -> service.updateProfile(
                        PATIENT_EMAIL,
                        request("Tên", "", tomorrow.toString(), "", "")
                )
        );
        assertThrows(
                IllegalArgumentException.class,
                () -> service.updateProfile(
                        PATIENT_EMAIL,
                        request("Tên", "", "1990-2-01", "", "")
                )
        );
        assertThrows(
                IllegalArgumentException.class,
                () -> service.updateProfile(
                        PATIENT_EMAIL,
                        request("Tên", "", "", "UNKNOWN", "")
                )
        );
        assertThrows(
                IllegalArgumentException.class,
                () -> service.updateProfile(
                        PATIENT_EMAIL,
                        request("Tên", "", "", "", "A".repeat(256))
                )
        );
        verifyNoInteractions(userRepository);
    }

    private PatientProfileRequest request(
            String fullName,
            String phone,
            String dateOfBirth,
            String gender,
            String address
    ) {
        return new PatientProfileRequest(
                fullName,
                phone,
                dateOfBirth,
                gender,
                address
        );
    }
}
