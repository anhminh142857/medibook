package com.medibook.backend.repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.medibook.backend.entity.PaymentStatus;
import com.medibook.backend.entity.PaymentTransaction;

import jakarta.persistence.LockModeType;

public interface PaymentTransactionRepository
        extends JpaRepository<PaymentTransaction, Long> {

    Optional<PaymentTransaction> findByTxnRef(String txnRef);

    boolean existsByAppointment_IdAndStatus(
            Long appointmentId,
            PaymentStatus status
    );

    Optional<PaymentTransaction>
    findFirstByAppointment_IdOrderByCreatedAtDescIdDesc(
            Long appointmentId
    );

    List<PaymentTransaction>
    findAllByAppointment_IdOrderByCreatedAtDescIdDesc(
            Long appointmentId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select p
            from PaymentTransaction p
            where p.appointment.id = :appointmentId
            order by p.createdAt desc, p.id desc
            """)
    List<PaymentTransaction>
    findAllByAppointment_IdForUpdate(
            @Param("appointmentId") Long appointmentId
    );

    List<PaymentTransaction>
    findAllByAppointment_IdAndProviderOrderByCreatedAtDescIdDesc(
            Long appointmentId,
            String provider
    );

    @Query("""
            select p.appointment.id as appointmentId,
                   p.status as status,
                   p.provider as provider,
                   p.expiresAt as expiresAt,
                   p.requiresReview as requiresReview
            from PaymentTransaction p
            where p.appointment.id in :appointmentIds
            order by p.createdAt desc, p.id desc
            """)
    List<RecentPaymentProjection> findRecentPaymentsForAppointments(
            @Param("appointmentIds") Collection<Long> appointmentIds
    );

    @Query("""
            select p.appointment.id as appointmentId,
                   p.status as status,
                   p.provider as provider,
                   p.amount as amount,
                   p.requiresReview as requiresReview
            from PaymentTransaction p
            where p.appointment.id in :appointmentIds
            order by p.appointment.id asc, p.createdAt desc, p.id desc
            """)
    List<DoctorAppointmentPaymentProjection>
    findDoctorPaymentsForAppointments(
            @Param("appointmentIds") Collection<Long> appointmentIds
    );

    @Query("""
            select p.appointment.id as appointmentId,
                   p.status as status,
                   p.provider as provider,
                   p.amount as amount,
                   p.expiresAt as expiresAt,
                   p.requiresReview as requiresReview
            from PaymentTransaction p
            where p.appointment.id in :appointmentIds
            order by p.appointment.id asc, p.createdAt desc, p.id desc
            """)
    List<AdminAppointmentPaymentProjection>
    findAdminPaymentsForAppointments(
            @Param("appointmentIds") Collection<Long> appointmentIds
    );

    @Query("""
            select p.provider as provider,
                   count(p.id) as paidCount,
                   sum(p.amount) as paidAmount
            from PaymentTransaction p
            where p.status = :status
              and p.paidAt >= :from
              and p.paidAt < :to
              and p.currency = 'VND'
            group by p.provider
            order by p.provider
            """)
    List<ProviderPaymentSummaryProjection> summarizePaidByProvider(
            @Param("status") PaymentStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    @Query("""
            select count(case when p.expiresAt > :now
                              then p.id else null end) as pendingCount,
                   count(case when p.expiresAt <= :now
                              then p.id else null end) as expiredCount
            from PaymentTransaction p
            where p.status = :status
              and p.createdAt >= :from
              and p.createdAt < :to
              and p.currency = 'VND'
            """)
    PendingPaymentCountsProjection countPendingAndExpired(
            @Param("status") PaymentStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("now") LocalDateTime now
    );

    @Query("""
            select p.appointment.id
            from PaymentTransaction p
            where p.txnRef = :txnRef
            """)
    Optional<Long> findAppointmentIdByTxnRef(
            @Param("txnRef") String txnRef
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select p
            from PaymentTransaction p
            where p.txnRef = :txnRef
            """)
    Optional<PaymentTransaction> findByTxnRefForUpdate(
            @Param("txnRef") String txnRef
    );

    interface ProviderPaymentSummaryProjection {
        String getProvider();

        Long getPaidCount();

        Long getPaidAmount();
    }

    interface PendingPaymentCountsProjection {
        Long getPendingCount();

        Long getExpiredCount();
    }

    interface RecentPaymentProjection {
        Long getAppointmentId();

        PaymentStatus getStatus();

        String getProvider();

        LocalDateTime getExpiresAt();

        boolean getRequiresReview();
    }

    interface DoctorAppointmentPaymentProjection {
        Long getAppointmentId();

        PaymentStatus getStatus();

        String getProvider();

        Long getAmount();

        boolean getRequiresReview();
    }

    interface AdminAppointmentPaymentProjection {
        Long getAppointmentId();

        PaymentStatus getStatus();

        String getProvider();

        Long getAmount();

        LocalDateTime getExpiresAt();

        boolean getRequiresReview();
    }
}