package com.medibook.backend.controller;

import java.security.Principal;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.medibook.backend.dto.VnpayPaymentResponse;
import com.medibook.backend.service.VnpayPaymentService;

@RestController
@RequestMapping("/api/payments/vnpay")
public class VnpayPaymentController {

    private final VnpayPaymentService paymentService;

    public VnpayPaymentController(VnpayPaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/appointments/{appointmentId}")
    public ResponseEntity<VnpayPaymentResponse> createPayment(
            Principal principal,
            @PathVariable Long appointmentId,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(paymentService.createPayment(
                requireEmail(principal),
                appointmentId,
                clientIp(request)
        ));
    }

    private String clientIp(HttpServletRequest request) {
        String remoteAddress = request.getRemoteAddr();

        if (remoteAddress == null
                || remoteAddress.length() < 7
                || remoteAddress.length() > 45
                || !remoteAddress.matches("[0-9A-Fa-f:.]+")) {
            return "127.0.0.1";
        }

        return remoteAddress;
    }

    private String requireEmail(Principal principal) {
        if (principal == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui long dang nhap."
            );
        }

        return principal.getName();
    }
}
