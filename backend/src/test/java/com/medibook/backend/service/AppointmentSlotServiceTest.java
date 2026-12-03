package com.medibook.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.medibook.backend.dto.AppointmentSlotRequest;
import com.medibook.backend.entity.AppointmentSlot;
import com.medibook.backend.entity.Doctor;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.AppointmentSlotRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

@ExtendWith(MockitoExtension.class)
class AppointmentSlotServiceTest {

    private static final Long SLOT_ID = 41L;
    private static final Long DOCTOR_ID = 9L;

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private AppointmentSlotRepository appointmentSlotRepository;

    @Mock
    private EntityManager entityManager;

    private AppointmentSlotService service;
    private AppointmentSlot slot;
    private Doctor doctor;

    @BeforeEach
    void setUp() {
        service = new AppointmentSlotService(
                appointmentRepository,
                appointmentSlotRepository,
                entityManager
        );

        doctor = new Doctor();
        doctor.setId(DOCTOR_ID);
        doctor.setFullName("Bác sĩ thử nghiệm");

        slot = new AppointmentSlot();
        slot.setId(SLOT_ID);
        slot.setDoctor(doctor);
        slot.setSlotDate(LocalDate.now().plusDays(2));
        slot.setStartTime(LocalTime.of(9, 0));
        slot.setEndTime(LocalTime.of(10, 0));
        slot.setStatus("AVAILABLE");
    }

    @Test
    void updateSlotReturnsNotFoundWhenSlotDoesNotExist() {
        when(appointmentSlotRepository.findByIdForUpdate(SLOT_ID))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.updateSlot(SLOT_ID, request(null, futureDate()))
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verifyNoInteractions(appointmentRepository, entityManager);
    }

    @Test
    void updateSlotRejectsNonAvailableSlot() {
        slot.setStatus("BOOKED");
        when(appointmentSlotRepository.findByIdForUpdate(SLOT_ID))
                .thenReturn(Optional.of(slot));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.updateSlot(SLOT_ID, request(null, futureDate()))
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertEquals(
                "Khung giờ đã có lịch hẹn, không thể sửa.",
                exception.getReason()
        );
        verifyNoInteractions(appointmentRepository, entityManager);
    }

    @Test
    void updateSlotRejectsAnyReferencedAppointment() {
        when(appointmentSlotRepository.findByIdForUpdate(SLOT_ID))
                .thenReturn(Optional.of(slot));
        when(appointmentRepository.existsBySlot_Id(SLOT_ID))
                .thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.updateSlot(SLOT_ID, request(null, futureDate()))
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertEquals(
                "Khung giờ đã có lịch hẹn, không thể sửa.",
                exception.getReason()
        );
        verifyNoInteractions(entityManager);
    }

    @Test
    void updateSlotRejectsInvalidTimeRange() {
        when(appointmentSlotRepository.findByIdForUpdate(SLOT_ID))
                .thenReturn(Optional.of(slot));
        when(appointmentRepository.existsBySlot_Id(SLOT_ID))
                .thenReturn(false);

        AppointmentSlotRequest request = request(null, futureDate());
        request.setStartTime(LocalTime.of(11, 0));
        request.setEndTime(LocalTime.of(10, 0));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.updateSlot(SLOT_ID, request)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(entityManager);
    }

    @Test
    void updateSlotRejectsPastStartTime() {
        LocalDate pastDate = LocalDate.now().minusDays(1);
        when(appointmentSlotRepository.findByIdForUpdate(SLOT_ID))
                .thenReturn(Optional.of(slot));
        when(appointmentRepository.existsBySlot_Id(SLOT_ID))
                .thenReturn(false);
        when(entityManager.find(
                Doctor.class,
                DOCTOR_ID,
                LockModeType.PESSIMISTIC_WRITE
        )).thenReturn(doctor);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.updateSlot(
                        SLOT_ID,
                        request(null, pastDate)
                )
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(appointmentSlotRepository, never())
                .countOverlappingSlotsExcludingId(
                        DOCTOR_ID,
                        pastDate,
                        LocalTime.of(11, 0),
                        LocalTime.NOON,
                        SLOT_ID
                );
    }

    @Test
    void updateSlotRejectsOverlappingSlot() {
        LocalDate newDate = futureDate();
        when(appointmentSlotRepository.findByIdForUpdate(SLOT_ID))
                .thenReturn(Optional.of(slot));
        when(appointmentRepository.existsBySlot_Id(SLOT_ID))
                .thenReturn(false);
        when(entityManager.find(
                Doctor.class,
                DOCTOR_ID,
                LockModeType.PESSIMISTIC_WRITE
        )).thenReturn(doctor);
        when(appointmentSlotRepository.countOverlappingSlotsExcludingId(
                DOCTOR_ID,
                newDate,
                LocalTime.of(11, 0),
                LocalTime.NOON,
                SLOT_ID
        )).thenReturn(1L);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.updateSlot(SLOT_ID, request(null, newDate))
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(appointmentSlotRepository, never()).saveAndFlush(slot);
    }

    @Test
    void updateSlotKeepsDoctorAndExcludesItselfFromOverlapCheck() {
        LocalDate newDate = futureDate();
        when(appointmentSlotRepository.findByIdForUpdate(SLOT_ID))
                .thenReturn(Optional.of(slot));
        when(appointmentRepository.existsBySlot_Id(SLOT_ID))
                .thenReturn(false);
        when(entityManager.find(
                Doctor.class,
                DOCTOR_ID,
                LockModeType.PESSIMISTIC_WRITE
        )).thenReturn(doctor);
        when(appointmentSlotRepository.countOverlappingSlotsExcludingId(
                DOCTOR_ID,
                newDate,
                LocalTime.of(11, 0),
                LocalTime.NOON,
                SLOT_ID
        )).thenReturn(0L);
        when(appointmentSlotRepository.saveAndFlush(slot)).thenReturn(slot);

        var response = service.updateSlot(
                SLOT_ID,
                request(null, newDate)
        );

        assertEquals(DOCTOR_ID, slot.getDoctor().getId());
        assertEquals(newDate, slot.getSlotDate());
        assertEquals(DOCTOR_ID, response.getDoctorId());
        verify(appointmentSlotRepository)
                .countOverlappingSlotsExcludingId(
                        DOCTOR_ID,
                        newDate,
                        LocalTime.of(11, 0),
                        LocalTime.NOON,
                        SLOT_ID
                );
    }

    @Test
    void deleteSlotReturnsNotFoundWhenSlotDoesNotExist() {
        when(appointmentSlotRepository.findByIdForUpdate(SLOT_ID))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteSlot(SLOT_ID)
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verifyNoInteractions(appointmentRepository);
    }

    @Test
    void deleteSlotRejectsNonAvailableSlot() {
        slot.setStatus("CANCELLED");
        when(appointmentSlotRepository.findByIdForUpdate(SLOT_ID))
                .thenReturn(Optional.of(slot));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteSlot(SLOT_ID)
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertEquals(
                "Khung giờ đã có lịch hẹn, không thể xóa.",
                exception.getReason()
        );
        verifyNoInteractions(appointmentRepository);
        verify(appointmentSlotRepository, never()).delete(slot);
    }

    @Test
    void deleteSlotRejectsAnyReferencedAppointment() {
        when(appointmentSlotRepository.findByIdForUpdate(SLOT_ID))
                .thenReturn(Optional.of(slot));
        when(appointmentRepository.existsBySlot_Id(SLOT_ID))
                .thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteSlot(SLOT_ID)
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertEquals(
                "Khung giờ đã có lịch hẹn, không thể xóa.",
                exception.getReason()
        );
        verify(appointmentSlotRepository, never()).delete(slot);
    }

    @Test
    void deleteSlotRemovesAnAvailableUnreferencedSlot() {
        when(appointmentSlotRepository.findByIdForUpdate(SLOT_ID))
                .thenReturn(Optional.of(slot));
        when(appointmentRepository.existsBySlot_Id(SLOT_ID))
                .thenReturn(false);

        service.deleteSlot(SLOT_ID);

        verify(appointmentSlotRepository).delete(slot);
        verify(appointmentSlotRepository).flush();
    }

    private AppointmentSlotRequest request(
            Long doctorId,
            LocalDate slotDate
    ) {
        AppointmentSlotRequest request = new AppointmentSlotRequest();
        request.setDoctorId(doctorId);
        request.setSlotDate(slotDate);
        request.setStartTime(LocalTime.of(11, 0));
        request.setEndTime(LocalTime.NOON);
        return request;
    }

    private LocalDate futureDate() {
        return LocalDate.now().plusDays(3);
    }
}
