# PHẦN C. CẤU TRÚC DỰ ÁN (Chương 3)

## C1. Backend

Cây package chính:

```text
backend/src/main/java/com/medibook/backend/
├── BackendApplication
├── config/
├── controller/
├── dto/
├── entity/
├── repository/
└── service/
```

### `config`

| Class | Vai trò |
|---|---|
| [AdminInitializer.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/config/AdminInitializer.java) | Khởi tạo tài khoản quản trị từ cấu hình; không trích giá trị đăng nhập. |
| [DataInitializer.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/config/DataInitializer.java) | Khởi tạo ba role nếu chưa tồn tại. |
| [DataSeeder.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/config/DataSeeder.java) | Nạp dữ liệu mẫu có điều kiện cấu hình. |
| [JwtAuthenticationFilter.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/config/JwtAuthenticationFilter.java) | Đọc và xác minh Bearer JWT, thiết lập SecurityContext. |
| [MethodSecurityConfig.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/config/MethodSecurityConfig.java) | Bật bảo vệ ở cấp method. |
| [SecurityConfig.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/config/SecurityConfig.java) | Cấu hình filter chain, quyền endpoint, CORS và BCrypt. |
| [VnpayProperties.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/config/VnpayProperties.java) | Đọc/kiểm tra cấu hình kết nối VNPay. |

### `controller`

| Class | Vai trò |
|---|---|
| [AdminAppointmentController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/AdminAppointmentController.java) | Truy vấn, lọc và xác nhận lịch ở trang quản trị. |
| [AdminDashboardSummaryController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/AdminDashboardSummaryController.java) | Endpoint thống kê dashboard quản trị. |
| [AiAssistantController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/AiAssistantController.java) | Nhận câu hỏi và trả lời từ trợ lý AI. |
| [AppointmentController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/AppointmentController.java) | Bệnh nhân xem, tạo và hủy lịch. |
| [AppointmentSlotController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/AppointmentSlotController.java) | Xem slot và CRUD slot dành cho admin. |
| [AuthController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/AuthController.java) | Đăng ký, đăng nhập cục bộ và Google. |
| [CurrentUserController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/CurrentUserController.java) | Trả thông tin người dùng hiện hành. |
| [DoctorAccountController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/DoctorAccountController.java) | Admin liên kết email/tài khoản với hồ sơ bác sĩ. |
| [DoctorAppointmentController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/DoctorAppointmentController.java) | Bác sĩ xem, xác nhận và hoàn thành lịch. |
| [DoctorController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/DoctorController.java) | Xem danh mục bác sĩ và CRUD quản trị bác sĩ. |
| [PatientProfileController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/PatientProfileController.java) | Xem/cập nhật hồ sơ của bệnh nhân hiện hành. |
| [SepayPaymentController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/SepayPaymentController.java) | Tạo/xem thanh toán SePay của bệnh nhân. |
| [SepayWebhookController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/SepayWebhookController.java) | Nhận webhook và kiểm tra API key. |
| [SpecialtyController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/SpecialtyController.java) | Xem danh mục và CRUD quản trị chuyên khoa. |
| [VnpayIpnController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/VnpayIpnController.java) | Endpoint IPN VNPay tại `/api/payments/vnpay/ipn` và `/ipn`. |
| [VnpayPaymentController.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/controller/VnpayPaymentController.java) | Tạo URL thanh toán VNPay cho lịch. |

Các kiểu lồng trong controller: `GoogleLoginRequest`, `ChatRequest`, `ChatResponse`, `DateRange`, `ErrorResponse`, `LinkDoctorAccountRequest`.

### `dto`

| Class | Vai trò |
|---|---|
| [AdminAppointmentPageResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/AdminAppointmentPageResponse.java) | Dữ liệu một trang lịch quản trị. |
| [AdminAppointmentResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/AdminAppointmentResponse.java) | Thông tin lịch dành cho admin. |
| [AdminDashboardSummaryResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/AdminDashboardSummaryResponse.java) | Cấu trúc dữ liệu thống kê dashboard. |
| [AppointmentRequest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/AppointmentRequest.java) | Dữ liệu yêu cầu tạo lịch. |
| [AppointmentResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/AppointmentResponse.java) | Dữ liệu lịch trả về API. |
| [AppointmentSlotRequest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/AppointmentSlotRequest.java) | Dữ liệu tạo/sửa slot. |
| [AppointmentSlotResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/AppointmentSlotResponse.java) | Dữ liệu slot trả về API. |
| [AuthResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/AuthResponse.java) | Thông tin user, role và token phản hồi xác thực. |
| [DoctorAppointmentResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/DoctorAppointmentResponse.java) | Dữ liệu lịch dành cho bác sĩ. |
| [DoctorRequest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/DoctorRequest.java) | Dữ liệu tạo/sửa bác sĩ. |
| [DoctorResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/DoctorResponse.java) | Dữ liệu bác sĩ và chuyên khoa trả về API. |
| [LoginRequest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/LoginRequest.java) | Dữ liệu đăng nhập. |
| [PatientProfileRequest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/PatientProfileRequest.java) | Dữ liệu cập nhật hồ sơ bệnh nhân. |
| [PatientProfileResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/PatientProfileResponse.java) | Hồ sơ bệnh nhân trả về API. |
| [RegisterRequest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/RegisterRequest.java) | Dữ liệu đăng ký bệnh nhân. |
| [SepayPaymentResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/SepayPaymentResponse.java) | Thông tin giao dịch/hướng dẫn SePay. |
| [SpecialtyRequest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/SpecialtyRequest.java) | Dữ liệu tạo/sửa chuyên khoa. |
| [SpecialtyResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/SpecialtyResponse.java) | Chuyên khoa trả về API. |
| [VnpayIpnResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/VnpayIpnResponse.java) | Mã phản hồi IPN VNPay. |
| [VnpayPaymentResponse.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/dto/VnpayPaymentResponse.java) | Thông tin giao dịch/URL VNPay. |

### `entity`

| Class | Vai trò |
|---|---|
| [Appointment.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/entity/Appointment.java) | Entity bảng `appointments`. |
| [AppointmentSlot.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/entity/AppointmentSlot.java) | Entity bảng `appointment_slots`. |
| [Doctor.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/entity/Doctor.java) | Entity bảng `doctors`. |
| [PaymentStatus.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/entity/PaymentStatus.java) | Enum trạng thái giao dịch. |
| [PaymentTransaction.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/entity/PaymentTransaction.java) | Entity bảng `payment_transactions`. |
| [Role.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/entity/Role.java) | Entity bảng `roles`. |
| [SepayWebhookEvent.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/entity/SepayWebhookEvent.java) | Entity bảng lưu dấu webhook SePay. |
| [Specialty.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/entity/Specialty.java) | Entity bảng `specialties`. |
| [User.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/entity/User.java) | Entity bảng `users`, quan hệ Many-to-Many tới role. |

### `repository`

| Interface | Vai trò |
|---|---|
| [AppointmentRepository.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/repository/AppointmentRepository.java) | Truy vấn/khóa lịch, lọc và thống kê lịch. |
| [AppointmentSlotRepository.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/repository/AppointmentSlotRepository.java) | Truy vấn/khóa slot, đếm slot chồng lấn. |
| [DoctorRepository.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/repository/DoctorRepository.java) | Truy vấn bác sĩ và liên kết chuyên khoa/tài khoản. |
| [PaymentTransactionRepository.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/repository/PaymentTransactionRepository.java) | Truy vấn, khóa và tổng hợp giao dịch thanh toán. |
| [RoleRepository.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/repository/RoleRepository.java) | Truy vấn role. |
| [SepayWebhookEventRepository.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/repository/SepayWebhookEventRepository.java) | Truy vấn dấu webhook SePay. |
| [SpecialtyRepository.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/repository/SpecialtyRepository.java) | Truy vấn chuyên khoa. |
| [UserRepository.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/repository/UserRepository.java) | Truy vấn người dùng theo email/ID và kiểm tra email. |

Hai repository có các projection interface lồng bên trong cho dữ liệu dashboard/lịch/thanh toán.

### `service`

| Class | Vai trò |
|---|---|
| [AdminAppointmentQueryService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/AdminAppointmentQueryService.java) | Lọc, phân trang và chuẩn hóa dữ liệu lịch cho admin. |
| [AdminDashboardSummaryService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/AdminDashboardSummaryService.java) | Tổng hợp số liệu dashboard. |
| [AiAssistantService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/AiAssistantService.java) | Gọi Spring AI/Ollama, giới hạn đồng thời và thời gian chờ. |
| [AppointmentQueryService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/AppointmentQueryService.java) | Truy vấn lịch của bệnh nhân hiện hành. |
| [AppointmentService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/AppointmentService.java) | Tạo/hủy lịch, cập nhật sau thanh toán và chuẩn bị email. |
| [AppointmentSlotService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/AppointmentSlotService.java) | CRUD slot, kiểm tra tương lai/chồng lấn và điều kiện xóa/sửa. |
| [AuthService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/AuthService.java) | Đăng ký bệnh nhân và đăng nhập mật khẩu. |
| [DoctorAccountService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/DoctorAccountService.java) | Liên kết user với hồ sơ bác sĩ. |
| [DoctorAppointmentService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/DoctorAppointmentService.java) | Liệt kê, xác nhận, hoàn thành lịch của bác sĩ/admin. |
| [DoctorService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/DoctorService.java) | CRUD bác sĩ và kiểm tra điều kiện xóa. |
| [EmailNotificationService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/EmailNotificationService.java) | Gửi email HTML sau commit qua Spring Mail. |
| [GoogleAuthService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/GoogleAuthService.java) | Đăng nhập/tạo user bằng Google credential đã xác minh. |
| [GoogleTokenVerifier.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/GoogleTokenVerifier.java) | Xác minh token và trích hồ sơ Google. |
| [JwtService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/JwtService.java) | Tạo và parse JWT. |
| [PatientProfileService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/PatientProfileService.java) | Đọc/cập nhật hồ sơ bệnh nhân. |
| [PendingPaymentHoldJob.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/PendingPaymentHoldJob.java) | Job hủy lịch giữ slot hết hạn và giải phóng slot. |
| [SepayPaymentService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/SepayPaymentService.java) | Tạo và truy vấn giao dịch SePay. |
| [SepayWebhookService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/SepayWebhookService.java) | Đối chiếu và xử lý webhook SePay, chống xử lý trùng. |
| [SpecialtyService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/SpecialtyService.java) | CRUD chuyên khoa và điều kiện xóa. |
| [VnpayGateway.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/VnpayGateway.java) | Tạo URL VNPay, parse query và xác minh chữ ký. |
| [VnpayPaymentService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/VnpayPaymentService.java) | Tạo/kiểm tra giao dịch thanh toán VNPay. |
| [VnpayWebhookService.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/service/VnpayWebhookService.java) | Xác minh IPN và cập nhật giao dịch/lịch. |

`GoogleProfile`, `DoctorAccountResponse`, `DoctorPaymentSummary` là các kiểu record lồng trong service/verifier tương ứng.

### Package gốc và test

- [BackendApplication.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/java/com/medibook/backend/BackendApplication.java): entry point Spring Boot; bật scheduling.
- Test nằm trong `backend/src/test/java/com/medibook/backend/`:
  - [BackendApplicationTests.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/BackendApplicationTests.java)
  - Controller: [PatientProfileControllerTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/controller/PatientProfileControllerTest.java), [AdminDashboardSummaryControllerTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/controller/AdminDashboardSummaryControllerTest.java), [AdminAppointmentControllerTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/controller/AdminAppointmentControllerTest.java).
  - Service: [DoctorServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/DoctorServiceTest.java), [DoctorAppointmentServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/DoctorAppointmentServiceTest.java), [AppointmentSlotServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/AppointmentSlotServiceTest.java), [AppointmentServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/AppointmentServiceTest.java), [AdminDashboardSummaryServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/AdminDashboardSummaryServiceTest.java), [AdminAppointmentQueryServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/AdminAppointmentQueryServiceTest.java), [SepayWebhookServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/SepayWebhookServiceTest.java), [SepayPaymentServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/SepayPaymentServiceTest.java), [PendingPaymentHoldJobTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/PendingPaymentHoldJobTest.java), [PatientProfileServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/PatientProfileServiceTest.java), [VnpayGatewayTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/VnpayGatewayTest.java), [SpecialtyServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/SpecialtyServiceTest.java), [VnpayPaymentServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/VnpayPaymentServiceTest.java), [VnpayWebhookServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/VnpayWebhookServiceTest.java).

## C2. Frontend

Routing được khai báo tập trung trong [`App.jsx`](C:/Users/142857/Documents/GitHub/medibook/frontend/src/App.jsx) bằng React Router; không thấy file định nghĩa riêng trong `src/routes/`. `ProtectedRoute` kiểm tra token/user/roles từ `localStorage`, redirect tới login hoặc trang mặc định theo vai trò. Token được gửi dưới dạng Bearer trong các API module; khi nhận lỗi xác thực, một số module xóa token/user và phát sự kiện `auth-changed`.

| File trong `src/api` | Vai trò |
|---|---|
| [adminAppointmentSlotApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/adminAppointmentSlotApi.js) | CRUD khung giờ quản trị. |
| [adminAppointmentsApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/adminAppointmentsApi.js) | Truy vấn/lọc lịch quản trị. |
| [adminDashboardApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/adminDashboardApi.js) | Lấy thống kê dashboard và xác nhận lịch admin. |
| [appointmentApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/appointmentApi.js) | Xem/tạo/hủy lịch bệnh nhân. |
| [appointmentSlotApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/appointmentSlotApi.js) | API khung giờ cho luồng đặt lịch. |
| [authApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/authApi.js) | Đăng ký và đăng nhập email/mật khẩu. |
| [bookingApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/bookingApi.js) | Lấy bác sĩ và slot phục vụ đặt lịch. |
| [doctorAccountApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/doctorAccountApi.js) | Liên kết tài khoản bác sĩ. |
| [doctorApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/doctorApi.js) | Đọc/CRUD bác sĩ. |
| [doctorAppointmentApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/doctorAppointmentApi.js) | Xem/xác nhận/hoàn thành lịch của bác sĩ. |
| [googleAuthApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/googleAuthApi.js) | Gửi credential Google tới backend. |
| [patientProfileApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/patientProfileApi.js) | Đọc/cập nhật hồ sơ bệnh nhân. |
| [requestError.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/requestError.js) | Chuẩn hóa thông báo lỗi request. |
| [sepayPaymentApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/sepayPaymentApi.js) | Tạo/xem thanh toán SePay. |
| [specialtyApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/specialtyApi.js) | Đọc/CRUD chuyên khoa. |
| [vnpayPaymentApi.js](C:/Users/142857/Documents/GitHub/medibook/frontend/src/api/vnpayPaymentApi.js) | Tạo giao dịch VNPay. |

| File trong `src/components` | Vai trò |
|---|---|
| [AiAssistant.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/components/AiAssistant.jsx) | Giao diện chat trợ lý AI. |
| [CatalogCards.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/components/CatalogCards.jsx) | Card chuyên khoa và bác sĩ. |
| [GoogleLoginButton.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/components/GoogleLoginButton.jsx) | Nút đăng nhập Google. |
| [Navbar.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/components/Navbar.jsx) | Điều hướng và trạng thái đăng nhập/role. |
| [ProtectedRoute.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/components/ProtectedRoute.jsx) | Bảo vệ trang theo trạng thái đăng nhập/role. |
| [SepayPaymentPanel.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/components/SepayPaymentPanel.jsx) | Panel hướng dẫn và theo dõi thanh toán SePay. |

| File trong `src/pages` | Vai trò |
|---|---|
| [AdminAppointmentSlots.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/AdminAppointmentSlots.jsx) | Quản lý khung giờ. |
| [AdminAppointments.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/AdminAppointments.jsx) | Danh sách/lọc và xử lý lịch quản trị. |
| [AdminDashboard.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/AdminDashboard.jsx) | Dashboard thống kê admin. |
| [AdminDoctors.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/AdminDoctors.jsx) | Quản lý bác sĩ và tài khoản liên kết. |
| [AdminSpecialties.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/AdminSpecialties.jsx) | Quản lý chuyên khoa. |
| [Booking.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Booking.jsx) | Chọn bác sĩ/slot và tạo lịch. |
| [DoctorAppointments.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/DoctorAppointments.jsx) | Danh sách và thao tác lịch của bác sĩ. |
| [DoctorDashboard.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/DoctorDashboard.jsx) | Trang tổng quan bác sĩ. |
| [Doctors.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Doctors.jsx) | Danh mục bác sĩ. |
| [Home.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Home.jsx) | Trang chủ và nội dung danh mục. |
| [Login.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Login.jsx) | Form đăng nhập. |
| [MyAppointments.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/MyAppointments.jsx) | Lịch hẹn bệnh nhân và thao tác thanh toán/hủy. |
| [Profile.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Profile.jsx) | Xem/cập nhật hồ sơ bệnh nhân. |
| [Register.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Register.jsx) | Form đăng ký. |
| [Specialties.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Specialties.jsx) | Danh mục chuyên khoa. |
| [VnpayReturn.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/VnpayReturn.jsx) | Trang tiếp nhận kết quả người dùng quay về từ VNPay. |

Các route chính: nhóm catalog có thể truy cập ẩn danh nhưng chặn admin/bác sĩ; `/admin...` dành admin; `/doctor...` dành bác sĩ; `/booking`, `/my-appointments`, `/profile`, `/payment/vnpay-return` dành bệnh nhân; `/login`, `/register` công khai; route không khớp hiển thị Not Found. Trong kiểm kê file không thấy mã nguồn bên dưới `src/context/` hoặc `src/routes/`; routing hiện nằm trong `App.jsx`.

## C3. Cấu hình và script

| File | Vai trò / giới hạn xác nhận |
|---|---|
| [README.md](C:/Users/142857/Documents/GitHub/medibook/README.md) | Các heading xác nhận tài liệu có phần tính năng, kiến trúc, công nghệ, cài đặt local, cấu hình, API, nghiệp vụ, DB, kiểm thử và triển khai. Chỉ đọc heading, không đọc nội dung có thể chứa thông tin tài khoản demo. |
| [setup.ps1](C:/Users/142857/Documents/GitHub/medibook/setup.ps1) | Không mở nội dung; chức năng cụ thể không xác định, chỉ có thể nhận diện đây là script setup theo tên. |
| [start-demo.ps1](C:/Users/142857/Documents/GitHub/medibook/start-demo.ps1), [start-demo.bat](C:/Users/142857/Documents/GitHub/medibook/start-demo.bat) | Không mở nội dung; mục đích khởi động demo chỉ suy ra từ tên, lệnh cụ thể không xác định. |
| [application-example.properties](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/resources/application-example.properties) | Mẫu cấu hình; chỉ dùng tên khóa, không nêu giá trị: datasource/JPA, `app.jwt.*`, `app.google.client-id`, `app.mail.*`, `spring.mail.*`, `app.sepay.*`, `app.vnpay.*`, `app.ai.enabled`, `spring.ai.ollama.*`. |
| [pom.xml](C:/Users/142857/Documents/GitHub/medibook/backend/pom.xml) | Khai báo Java, dependency và cấu hình build backend; không chạy Maven. |
| [package.json](C:/Users/142857/Documents/GitHub/medibook/frontend/package.json) | Khai báo dependency và script frontend `dev`, `build`, `lint`, `preview`; không chạy script. |

## Kết thúc

1. **Không xác định được:** giá trị cấu hình môi trường thật, tài khoản/secret đang dùng, cấu hình triển khai thực tế, phiên bản dependency được Spring Boot quản lý gián tiếp và DDL thực tế do database/provider tạo.
2. **Không đọc đầy đủ:** `application.properties`, nội dung `README.md`, `setup.ps1`, `start-demo.ps1`, `start-demo.bat`, các script `run-local` dưới backend, `database/data.sql`, `frontend/README.md`, `backend/HELP.md`, log và artifact trong `target/`. Các file `.env`/key/token nếu có: không mở; sự tồn tại không xác định. Không trích giá trị secret hay thông tin đăng nhập.
3. **Xác nhận:** không sửa, tạo hoặc xóa file; không chạy lệnh, build hay test.
