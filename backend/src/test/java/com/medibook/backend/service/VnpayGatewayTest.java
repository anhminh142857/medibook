package com.medibook.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.medibook.backend.config.VnpayProperties;

class VnpayGatewayTest {

    private VnpayGateway gateway;

    @BeforeEach
    void setUp() {
        gateway = new VnpayGateway(new VnpayProperties(
                "ABCD1234",
                "unit-test-secret",
                "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
                "http://localhost:5173/payment/vnpay-return",
                15
        ));
    }

    @Test
    void createsSortedEncodedUrlWithScaledAmountAndValidSignature() {
        LocalDateTime createdAt =
                LocalDateTime.of(2026, 11, 30, 12, 0, 0);
        LocalDateTime expiresAt = createdAt.plusMinutes(10);

        String url = gateway.createPaymentUrl(
                "MB123",
                100_000L,
                createdAt,
                expiresAt,
                "127.0.0.1"
        );

        assertTrue(url.contains("vnp_Amount=10000000"));
        assertTrue(url.contains("vnp_CreateDate=20261130120000"));
        assertTrue(url.contains(
                "vnp_ExpireDate=20261130121000"
        ));
        assertTrue(url.contains(
                "vnp_OrderInfo=Thanh+toan+lich+kham+MediBook+MB123"
        ));

        Map<String, String> parameters = gateway.parseRawQuery(
                url.substring(url.indexOf('?') + 1)
        );

        assertTrue(gateway.hasValidSignature(parameters));
        assertEquals("10000000", parameters.get("vnp_Amount"));
        assertEquals("MB123", parameters.get("vnp_TxnRef"));
    }

    @Test
    void rejectsTamperedSignatureAndDuplicateQueryParameters() {
        String url = gateway.createPaymentUrl(
                "MB123",
                100_000L,
                LocalDateTime.of(2026, 11, 30, 12, 0, 0),
                LocalDateTime.of(2026, 11, 30, 12, 10, 0),
                "127.0.0.1"
        );

        Map<String, String> parameters = gateway.parseRawQuery(
                url.substring(url.indexOf('?') + 1)
        );
        parameters.put("vnp_Amount", "1");

        assertFalse(gateway.hasValidSignature(parameters));
        assertThrows(
                IllegalArgumentException.class,
                () -> gateway.parseRawQuery(
                        "vnp_TxnRef=MB123&vnp_TxnRef=MB124"
                )
        );
    }
}
