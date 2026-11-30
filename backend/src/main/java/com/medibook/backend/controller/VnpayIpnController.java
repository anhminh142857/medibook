package com.medibook.backend.controller;

import jakarta.servlet.http.HttpServletRequest;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.medibook.backend.dto.VnpayIpnResponse;
import com.medibook.backend.service.VnpayWebhookService;

@RestController
public class VnpayIpnController {

    private static final Logger log =
            LoggerFactory.getLogger(VnpayIpnController.class);

    private final VnpayWebhookService webhookService;

    public VnpayIpnController(VnpayWebhookService webhookService) {
        this.webhookService = webhookService;
    }

    @GetMapping({"/api/payments/vnpay/ipn", "/ipn"})
    public ResponseEntity<VnpayIpnResponse> receive(
            HttpServletRequest request
    ) {
        try {
            return ResponseEntity.ok(
                    webhookService.handleRawQuery(request.getQueryString())
            );
        } catch (Exception exception) {
            log.error(
                    "VNPAY_IPN txnRef=UNAVAILABLE "
                            + "responseCode=UNAVAILABLE result=ERROR"
            );
            return ResponseEntity.ok(
                    new VnpayIpnResponse("99", "Unknown error")
            );
        }
    }
}
