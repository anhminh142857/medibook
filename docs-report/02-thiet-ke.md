# PHẦN B. THIẾT KẾ HỆ THỐNG (Chương 2)

## B1. Cơ sở dữ liệu

Các kiểu SQL dưới đây là kiểu suy ra từ kiểu Java/JPA và độ dài khai báo; kiểu thực tế phụ thuộc dialect/cấu hình Hibernate. `NULL mặc định` nghĩa là mã không đặt `nullable=false` (ngoại trừ PK). Mã nguồn không khai báo DDL thủ công trong entity.

| Bảng | Cột: kiểu, nullability, khóa/ghi chú |
|---|---|
| `users` | `id BIGINT` NOT NULL, PK, identity; `full_name VARCHAR(100)` NOT NULL; `email VARCHAR(255)` NOT NULL, UNIQUE; `phone VARCHAR(20)` NULL; `date_of_birth DATE` NULL; `gender VARCHAR(20)` NULL; `address VARCHAR(255)` NULL; `password_hash VARCHAR(255)` NULL; `provider VARCHAR(20)` NOT NULL; `provider_id VARCHAR(255)` NULL; `status VARCHAR(20)` NOT NULL; `created_at DATETIME` NOT NULL. |
| `roles` | `id BIGINT` NOT NULL, PK, identity; `name VARCHAR(30)` NOT NULL, UNIQUE. |
| `user_roles` | Bảng nối Many-to-Many do JPA tạo: `user_id BIGINT`, FK → `users.id`; `role_id BIGINT`, FK → `roles.id`; JPA dùng cặp khóa làm khóa của bảng nối. Tên cột được khai báo trong `@JoinTable`; nullability vật lý phụ thuộc schema do provider tạo. |
| `specialties` | `id BIGINT` NOT NULL, PK, identity; `name VARCHAR(100)` NOT NULL; `description TEXT` NULL mặc định. |
| `doctors` | `id BIGINT` NOT NULL, PK, identity; `full_name VARCHAR(100)` NOT NULL; `phone VARCHAR(20)` NULL; `bio VARCHAR(255)` NULL; `specialty_id BIGINT` NOT NULL, FK → `specialties.id`; `user_id BIGINT` NULL, UNIQUE, FK → `users.id`. |
| `appointment_slots` | `id BIGINT` NOT NULL, PK, identity; `doctor_id BIGINT` NOT NULL, FK → `doctors.id`; `slot_date DATE` NOT NULL; `start_time TIME` NOT NULL; `end_time TIME` NOT NULL; `status VARCHAR(20)` NOT NULL. |
| `appointments` | `id BIGINT` NOT NULL, PK, identity; `patient_id BIGINT` NOT NULL, FK → `users.id`; `doctor_id BIGINT` NOT NULL, FK → `doctors.id`; `slot_id BIGINT` NOT NULL, FK → `appointment_slots.id`; `status VARCHAR(20)` NOT NULL; `created_at DATETIME` NOT NULL. |
| `payment_transactions` | `id BIGINT` NOT NULL, PK, identity; `appointment_id BIGINT` NOT NULL, FK → `appointments.id`; `txn_ref VARCHAR(100)` NOT NULL, UNIQUE; `amount BIGINT` NOT NULL; `currency VARCHAR(3)` NOT NULL; `provider VARCHAR(20)` NOT NULL; `status VARCHAR(20)` NOT NULL, enum lưu dạng chuỗi; `gateway_transaction_no VARCHAR(100)` NULL; `bank_code VARCHAR(20)` NULL; `response_code VARCHAR(10)` NULL; `gateway_transaction_status VARCHAR(10)` NULL; `payment_url VARCHAR(4096)` NULL; `expires_at DATETIME` NOT NULL; `paid_at DATETIME` NULL; `requires_review BOOLEAN` NOT NULL; `review_reason VARCHAR(500)` NULL; `created_at DATETIME` NOT NULL; `updated_at DATETIME` NOT NULL. Có index trên `(appointment_id, status)`. |
| `sepay_webhook_events` | `event_key VARCHAR(80)` NOT NULL, PK; `payload_hash VARCHAR(64)` NOT NULL; `outcome VARCHAR(30)` NOT NULL; `payment_id BIGINT` NULL (entity không khai báo FK); `note VARCHAR(255)` NOT NULL; `received_at DATETIME` NOT NULL. |

Các giá trị khởi tạo trong entity gồm trạng thái người dùng `ACTIVE`, provider `LOCAL`, lịch hẹn `PENDING`, slot `AVAILABLE`, giao dịch `PENDING`; đây là giá trị mặc định trong mã, không phải ràng buộc enum DB. `PaymentStatus` có `PENDING`, `SUCCESS`, `FAILED`.

**Quan hệ:** `Specialty` 1–n `Doctor`; `Doctor` 1–n `AppointmentSlot` và 1–n `Appointment`; `User` 1–n `Appointment` với vai trò bệnh nhân; `AppointmentSlot` 1–n `Appointment` theo cấu trúc FK; `Appointment` 1–n `PaymentTransaction`; `User` n–n `Role` qua `user_roles`; `User` 1–0..1 `Doctor` do `doctors.user_id` unique và nullable. `sepay_webhook_events.payment_id` là cột số, không khai báo quan hệ JPA.

```mermaid
erDiagram
    USERS {
        BIGINT id PK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR phone
        DATE date_of_birth
        VARCHAR gender
        VARCHAR address
        VARCHAR password_hash
        VARCHAR provider
        VARCHAR provider_id
        VARCHAR status
        DATETIME created_at
    }
    ROLES {
        BIGINT id PK
        VARCHAR name UK
    }
    USER_ROLES {
        BIGINT user_id PK, FK
        BIGINT role_id PK, FK
    }
    SPECIALTIES {
        BIGINT id PK
        VARCHAR name
        TEXT description
    }
    DOCTORS {
        BIGINT id PK
        VARCHAR full_name
        VARCHAR phone
        VARCHAR bio
        BIGINT specialty_id FK
        BIGINT user_id FK, UK
    }
    APPOINTMENT_SLOTS {
        BIGINT id PK
        BIGINT doctor_id FK
        DATE slot_date
        TIME start_time
        TIME end_time
        VARCHAR status
    }
    APPOINTMENTS {
        BIGINT id PK
        BIGINT patient_id FK
        BIGINT doctor_id FK
        BIGINT slot_id FK
        VARCHAR status
        DATETIME created_at
    }
    PAYMENT_TRANSACTIONS {
        BIGINT id PK
        BIGINT appointment_id FK
        VARCHAR txn_ref UK
        BIGINT amount
        VARCHAR currency
        VARCHAR provider
        VARCHAR status
        DATETIME expires_at
        DATETIME paid_at
        BOOLEAN requires_review
        DATETIME created_at
        DATETIME updated_at
    }
    SEPAY_WEBHOOK_EVENTS {
        VARCHAR event_key PK
        VARCHAR payload_hash
        VARCHAR outcome
        BIGINT payment_id
        VARCHAR note
        DATETIME received_at
    }

    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : assigned
    USERS o|--o| DOCTORS : linked_account
    SPECIALTIES ||--o{ DOCTORS : classifies
    DOCTORS ||--o{ APPOINTMENT_SLOTS : offers
    USERS ||--o{ APPOINTMENTS : books
    DOCTORS ||--o{ APPOINTMENTS : attends
    APPOINTMENT_SLOTS ||--o{ APPOINTMENTS : scheduled_for
    APPOINTMENTS ||--o{ PAYMENT_TRANSACTIONS : paid_by
```

## B2. Công nghệ sử dụng

| Nhóm | Công nghệ | Phiên bản ghi trong manifest | Vai trò |
|---|---|---:|---|
| Backend | Java | 17 | Ngôn ngữ backend. |
| Backend | Spring Boot | 4.1.2 | Parent quản lý backend/dependency. |
| Backend | Spring AI | 2.0.0 | Tích hợp chat model Ollama. |
| Backend | Spring Web MVC, Data JPA, Security, Validation, Mail, OAuth2 Client | Không khai báo riêng; do parent quản lý | REST, persistence, bảo mật, validation, email và OAuth client. |
| Database | MySQL Connector/J | Không khai báo riêng; do parent quản lý | JDBC driver; cấu hình mẫu trỏ MySQL. |
| Frontend | React / React DOM | ^19.3.1 | UI. |
| Frontend | React Router DOM | ^7.18.5 | Routing SPA. |
| Frontend | Axios | ^1.21.0 trong manifest | Dependency được khai báo; các API frontend được kiểm tra dùng `fetch`. |
| Frontend | Bootstrap | ^5.3.8 | CSS/UI framework. |
| Frontend/tooling | Vite | ^8.3.6; plugin React ^6.1.2 | Dev server và build frontend. |
| Frontend/tooling | oxlint | ^1.90.0 | Linter. |
| Khác | JJWT | 0.12.6 | Tạo và xác minh JWT. |
| Khác | Springdoc OpenAPI | 3.2.0 | OpenAPI/Swagger UI. |
| Khác | Google OAuth2 | Starter OAuth2 Client do parent quản lý; không thấy phiên bản riêng | Đăng nhập Google và xác minh credential. |
| Khác | VNPay | Không có SDK/dependency riêng | Tích hợp gateway bằng mã tự viết; xác thực chữ ký HMAC-SHA512. |
| Khác | SePay | Không có SDK/dependency riêng | Tạo hướng dẫn/mã giao dịch và xử lý webhook. |
| Khác | Spring Mail | Starter do parent quản lý | Gửi email HTML qua SMTP. |
| Khác | Ollama | Spring AI Ollama starter; Spring AI 2.0.0 | Cung cấp chat model cho trợ lý. |
| Kiểm thử | Spring Boot test starters, Mockito | Các starter do parent quản lý; Mockito được cấu hình trong Surefire | Unit/controller/service tests. |

Các phiên bản không được ghi trực tiếp trong [`pom.xml`](C:/Users/142857/Documents/GitHub/medibook/backend/pom.xml) được đánh dấu như vậy thay vì suy đoán phiên bản transitive.

## B3. Kiến trúc tổng quan và luồng xử lý

Request thông thường đi từ React qua HTTP/JSON tới Spring MVC Controller; controller nhận DTO và kiểm tra validation, service thực hiện nghiệp vụ trong transaction, repository dùng Spring Data JPA truy cập MySQL, rồi response JSON quay lại frontend. JWT filter xác thực trước khi request đến endpoint được bảo vệ.

- **VNPay:** bệnh nhân gọi endpoint tạo thanh toán; backend tạo transaction và URL có chữ ký, frontend chuyển người dùng sang gateway. VNPay gửi IPN về backend; backend kiểm tra chữ ký, mã merchant, mã giao dịch, số tiền và trạng thái rồi cập nhật transaction/lịch. Trang return của frontend không thay cho bước xác nhận IPN.
- **SePay:** backend tạo transaction với mã tham chiếu; bệnh nhân chuyển khoản theo hướng dẫn. SePay gọi webhook; controller kiểm tra cấu hình và API key, service đối chiếu payload với giao dịch/lịch rồi ghi nhận kết quả.
- **Email:** nghiệp vụ đăng ký gửi email sau khi transaction commit; sender dùng Spring Mail, và nội dung gửi có thể tắt bằng cấu hình.
- **AI:** endpoint chat chuyển câu hỏi tới Spring AI `ChatClient` và Ollama. Mã áp dụng prompt giới hạn phạm vi, không lưu lịch sử hội thoại trong service này.

```mermaid
sequenceDiagram
    actor B as Bệnh nhân
    participant FE as React frontend
    participant API as Spring MVC API
    participant S as AppointmentService
    participant DB as MySQL/JPA
    participant Pay as VNPay hoặc SePay
    participant Hook as Payment webhook/IPN
    participant Mail as Spring Mail

    B->>FE: Chọn bác sĩ và slot
    FE->>API: POST /api/appointments
    API->>S: Tạo lịch cho user hiện hành
    S->>DB: Khóa slot, kiểm tra trạng thái/thời điểm
    S->>DB: Tạo PENDING_PAYMENT, slot thành BOOKED
    API-->>FE: Thông tin lịch mới

    alt Chọn VNPay
        FE->>API: POST /api/payments/vnpay/appointments/{id}
        API->>DB: Tạo payment transaction
        API-->>FE: Payment URL
        FE->>Pay: Chuyển người dùng tới cổng VNPay
        Pay->>Hook: GET IPN với dữ liệu giao dịch/ký số
        Hook->>DB: Xác minh và cập nhật payment/lịch
    else Chọn SePay
        FE->>API: POST /api/payments/sepay/appointments/{id}
        API->>DB: Tạo transaction/mã chuyển khoản
        API-->>FE: Thông tin thanh toán
        Pay->>Hook: POST /api/payments/sepay/webhook
        Hook->>DB: Kiểm tra API key, đối chiếu payload, cập nhật giao dịch
    end

    opt Thanh toán được xác nhận
        Hook->>DB: Payment SUCCESS, lịch PENDING
        Hook->>Mail: Gửi thông báo sau commit
    end

    opt Quá hạn thanh toán
        API->>DB: Job định kỳ hủy lịch và mở lại slot
    end
```

## B4. Bảo mật

- **JWT:** token chứa email subject, user ID và roles; được ký bằng HMAC key lấy từ cấu hình. Filter đọc `Authorization: Bearer ...`, xác minh token, nạp user từ DB, từ chối user không tồn tại/không active. Không stateless session.
- **Phân quyền:** backend có `ROLE_PATIENT`, `ROLE_DOCTOR`, `ROLE_ADMIN`; endpoint được giới hạn bằng SecurityConfig và `@PreAuthorize`. Frontend lưu token và user trong `localStorage`, gửi Bearer token; route guard kiểm tra vai trò để điều hướng. Kiểm tra frontend không thay thế phân quyền backend.
- **Mật khẩu:** dùng `BCryptPasswordEncoder`; mã đăng ký lưu giá trị đã encode ở `password_hash`, đăng nhập so sánh qua encoder.
- **CORS:** cấu hình chỉ cho origin `http://localhost:5173`; khai báo các HTTP method thông dụng và headers `Authorization`, `Content-Type`, `Accept`; không bật credentials. CSRF bị tắt trong cấu hình stateless.
- **SePay webhook:** endpoint được permit ở security layer nhưng controller yêu cầu webhook bật và có API key; so sánh bằng `MessageDigest.isEqual`. Service có kiểm tra trùng sự kiện, fingerprint payload và đối chiếu giao dịch.
- **VNPay IPN:** endpoint public để gateway gọi; backend xác minh secure hash HMAC-SHA512 trước khi cập nhật giao dịch.
- Cấu hình thật cho DB, JWT, Google, SMTP và cổng thanh toán không được nêu giá trị trong báo cáo.
