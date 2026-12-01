package com.medibook.backend.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.medibook.backend.dto.PatientProfileRequest;
import com.medibook.backend.dto.PatientProfileResponse;
import com.medibook.backend.entity.User;
import com.medibook.backend.repository.UserRepository;

@Service
public class PatientProfileService {

    private static final ZoneId BUSINESS_ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Set<String> ALLOWED_GENDERS =
            Set.of("MALE", "FEMALE", "OTHER");

    private final UserRepository userRepository;

    public PatientProfileService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PatientProfileResponse getProfile(String email) {
        return toResponse(findUser(email));
    }

    @Transactional
    public PatientProfileResponse updateProfile(
            String email,
            PatientProfileRequest request
    ) {
        if (request == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu hồ sơ không hợp lệ."
            );
        }

        String fullName = normalizeRequired(request.fullName());
        if (fullName == null) {
            throw new IllegalArgumentException(
                    "Họ tên không được để trống."
            );
        }
        if (fullName.length() > 100) {
            throw new IllegalArgumentException(
                    "Họ tên không được vượt quá 100 ký tự."
            );
        }

        String phone = normalizeOptional(request.phone());
        if (phone != null && !phone.matches("0\\d{9}")) {
            throw new IllegalArgumentException(
                    "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0."
            );
        }

        LocalDate dateOfBirth = parseDateOfBirth(request.dateOfBirth());
        if (dateOfBirth != null
                && dateOfBirth.isAfter(LocalDate.now(BUSINESS_ZONE))) {
            throw new IllegalArgumentException(
                    "Ngày sinh không được ở trong tương lai."
            );
        }

        String gender = normalizeOptional(request.gender());
        if (gender != null && !ALLOWED_GENDERS.contains(gender)) {
            throw new IllegalArgumentException(
                    "Giới tính chỉ được là MALE, FEMALE hoặc OTHER."
            );
        }

        String address = normalizeOptional(request.address());
        if (address != null && address.length() > 255) {
            throw new IllegalArgumentException(
                    "Địa chỉ không được vượt quá 255 ký tự."
            );
        }

        User user = findUser(email);
        user.setFullName(fullName);
        user.setPhone(phone);
        user.setDateOfBirth(dateOfBirth);
        user.setGender(gender);
        user.setAddress(address);

        return toResponse(userRepository.save(user));
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Tài khoản không tồn tại."
                ));
    }

    private String normalizeRequired(String value) {
        if (value == null) {
            return null;
        }
        String normalized = value.trim();
        return normalized.isEmpty() ? null : normalized;
    }

    private String normalizeOptional(String value) {
        return normalizeRequired(value);
    }

    private LocalDate parseDateOfBirth(String value) {
        String normalized = normalizeOptional(value);
        if (normalized == null) {
            return null;
        }
        if (!normalized.matches("\\d{4}-\\d{2}-\\d{2}")) {
            throw new IllegalArgumentException(
                    "Ngày sinh phải có định dạng YYYY-MM-DD."
            );
        }
        try {
            return LocalDate.parse(normalized);
        } catch (DateTimeParseException exception) {
            throw new IllegalArgumentException(
                    "Ngày sinh không hợp lệ."
            );
        }
    }

    private PatientProfileResponse toResponse(User user) {
        return new PatientProfileResponse(
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getDateOfBirth(),
                user.getGender(),
                user.getAddress()
        );
    }
}
