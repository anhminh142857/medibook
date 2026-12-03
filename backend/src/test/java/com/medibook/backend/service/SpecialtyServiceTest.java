package com.medibook.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.medibook.backend.entity.Specialty;
import com.medibook.backend.repository.DoctorRepository;
import com.medibook.backend.repository.SpecialtyRepository;

@ExtendWith(MockitoExtension.class)
class SpecialtyServiceTest {

    private static final Long SPECIALTY_ID = 7L;

    @Mock
    private DoctorRepository doctorRepository;

    @Mock
    private SpecialtyRepository specialtyRepository;

    private SpecialtyService service;
    private Specialty specialty;

    @BeforeEach
    void setUp() {
        service = new SpecialtyService(doctorRepository, specialtyRepository);

        specialty = new Specialty();
        specialty.setId(SPECIALTY_ID);
        specialty.setName("Nội tổng quát");
    }

    @Test
    void deleteSpecialtyReturnsNotFoundWhenSpecialtyDoesNotExist() {
        when(specialtyRepository.findById(SPECIALTY_ID))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteSpecialty(SPECIALTY_ID)
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    @Test
    void deleteSpecialtyRejectsSpecialtyWithDoctors() {
        when(specialtyRepository.findById(SPECIALTY_ID))
                .thenReturn(Optional.of(specialty));
        when(doctorRepository.existsBySpecialty_Id(SPECIALTY_ID))
                .thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteSpecialty(SPECIALTY_ID)
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertEquals(
                "Chuyên khoa đang có bác sĩ, không thể xóa.",
                exception.getReason()
        );
        verify(specialtyRepository, never()).delete(specialty);
    }

    @Test
    void deleteSpecialtyRetainsConflictFallbackForDatabaseConstraint() {
        when(specialtyRepository.findById(SPECIALTY_ID))
                .thenReturn(Optional.of(specialty));
        when(doctorRepository.existsBySpecialty_Id(SPECIALTY_ID))
                .thenReturn(false);
        doThrow(new DataIntegrityViolationException("referenced"))
                .when(specialtyRepository)
                .delete(specialty);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteSpecialty(SPECIALTY_ID)
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(specialtyRepository, never()).flush();
    }

    @Test
    void deleteSpecialtyDeletesWhenItHasNoDoctors() {
        when(specialtyRepository.findById(SPECIALTY_ID))
                .thenReturn(Optional.of(specialty));
        when(doctorRepository.existsBySpecialty_Id(SPECIALTY_ID))
                .thenReturn(false);

        service.deleteSpecialty(SPECIALTY_ID);

        verify(specialtyRepository).delete(specialty);
        verify(specialtyRepository).flush();
    }
}
