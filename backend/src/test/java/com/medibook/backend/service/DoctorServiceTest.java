package com.medibook.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.medibook.backend.entity.Doctor;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.AppointmentSlotRepository;
import com.medibook.backend.repository.DoctorRepository;
import com.medibook.backend.repository.SpecialtyRepository;

@ExtendWith(MockitoExtension.class)
class DoctorServiceTest {

    private static final Long DOCTOR_ID = 12L;

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private AppointmentSlotRepository appointmentSlotRepository;

    @Mock
    private DoctorRepository doctorRepository;

    @Mock
    private SpecialtyRepository specialtyRepository;

    private DoctorService service;
    private Doctor doctor;

    @BeforeEach
    void setUp() {
        service = new DoctorService(
                appointmentRepository,
                appointmentSlotRepository,
                doctorRepository,
                specialtyRepository
        );

        doctor = new Doctor();
        doctor.setId(DOCTOR_ID);
        doctor.setFullName("Bác sĩ thử nghiệm");
    }

    @Test
    void deleteDoctorReturnsNotFoundWhenDoctorDoesNotExist() {
        when(doctorRepository.findById(DOCTOR_ID))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteDoctor(DOCTOR_ID)
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verifyNoInteractions(appointmentRepository, appointmentSlotRepository);
    }

    @Test
    void deleteDoctorRejectsAnyDoctorWithAppointments() {
        when(doctorRepository.findById(DOCTOR_ID))
                .thenReturn(Optional.of(doctor));
        when(appointmentRepository.existsByDoctor_Id(DOCTOR_ID))
                .thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteDoctor(DOCTOR_ID)
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertEquals(
                "Bác sĩ đã có lịch hẹn, không thể xóa.",
                exception.getReason()
        );
        verify(appointmentSlotRepository, never())
                .deleteByDoctor_Id(DOCTOR_ID);
        verify(doctorRepository, never()).delete(doctor);
    }

    @Test
    void deleteDoctorRemovesSlotsBeforeDoctorWhenThereAreNoAppointments() {
        when(doctorRepository.findById(DOCTOR_ID))
                .thenReturn(Optional.of(doctor));
        when(appointmentRepository.existsByDoctor_Id(DOCTOR_ID))
                .thenReturn(false);

        service.deleteDoctor(DOCTOR_ID);

        InOrder deletionOrder = inOrder(
                appointmentSlotRepository,
                doctorRepository
        );
        deletionOrder.verify(appointmentSlotRepository)
                .deleteByDoctor_Id(DOCTOR_ID);
        deletionOrder.verify(doctorRepository).delete(doctor);
        verify(doctorRepository).flush();
    }
}
