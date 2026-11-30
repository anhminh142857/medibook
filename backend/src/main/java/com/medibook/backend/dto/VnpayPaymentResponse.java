package com.medibook.backend.dto;

import java.time.LocalDateTime;

public record VnpayPaymentResponse(
        String paymentUrl,
        Long paymentId,
        String txnRef,
        Long amount,
        LocalDateTime expiresAt,
        String status
) {
}
