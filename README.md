# MediBook

MediBook là hệ thống đặt lịch khám bệnh trực tuyến gồm frontend React/Vite và backend Spring Boot REST API. Hệ thống hỗ trợ bệnh nhân đặt lịch, bác sĩ xác nhận và hoàn thành lịch khám, quản trị viên quản lý chuyên khoa/bác sĩ/khung giờ/lịch hẹn, thanh toán cọc, thông báo email và trợ lý AI.

## Mục lục

- [Tính năng](#tính-năng)
- [Kiến trúc](#kiến-trúc)
- [Công nghệ](#công-nghệ)
- [Cấu trúc dự án](#cấu-trúc-dự-án)
- [Yêu cầu môi trường](#yêu-cầu-môi-trường)
- [Chuẩn bị database](#chuẩn-bị-database)
- [Cách chạy thường dùng](#cách-chạy-thường-dùng)
- [Cấu hình backend](#cấu-hình-backend)
- [Cấu hình frontend](#cấu-hình-frontend)
- [Tài khoản dùng thử](#tài-khoản-dùng-thử)
- [API chính](#api-chính)
- [Luồng thanh toán](#luồng-thanh-toán)
- [Kiểm thử](#kiểm-thử)
- [Lỗi thường gặp](#lỗi-thường-gặp)
- [Bảo mật](#bảo-mật)

## Tính năng

### Bệnh nhân

- Xem chuyên khoa, bác sĩ và khung giờ trống.
- Đăng ký, đăng nhập bằng email/mật khẩu hoặc Google.
- Cập nhật hồ sơ.
- Đặt lịch, thanh toán cọc và hủy lịch khi được phép.
- Theo dõi trạng thái thanh toán và lịch hẹn.
- Hỏi trợ lý AI về cách sử dụng MediBook.

### Bác sĩ

- Xem lịch thuộc hồ sơ bác sĩ đã được quản trị viên liên kết.
- Xác nhận lịch đã thanh toán hợp lệ.
- Hoàn thành lịch sau khi giờ khám kết thúc.

### Quản trị viên

- Xem dashboard thống kê.
- Quản lý chuyên khoa.
- Tạo, sửa và xóa hồ sơ bác sĩ theo điều kiện nghiệp vụ.
- Liên kết tài khoản bác sĩ với hồ sơ.
- Quản lý khung giờ.
- Xem, lọc và xác nhận lịch hẹn.

## Kiến trúc

```text
Trình duyệt
    |
    +-- React + Vite -> REST API
    |
    +-- Spring Boot
           +-- Controller
           +-- Service
           +-- Spring Data JPA Repository
           +-- Entity/DTO
           +-- MySQL
```

- Frontend gọi backend tại `http://localhost:8080/api`.
- Backend cho phép CORS tại origin `http://localhost:5173`.
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`.
- Backend chạy với trạng thái không lưu session; frontend gửi JWT qua header `Authorization`.

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Backend | Java 17, Spring Boot 4.1.2 |
| Maven | Maven Wrapper; `distributionUrl` ghim Maven 3.10.0 |
| API | Spring Web MVC |
| Database | Spring Data JPA, Hibernate, MySQL |
| Bảo mật | Spring Security, JJWT 0.12.6, JWT, Google login |
| Email | Spring Mail |
| AI | Spring AI 2.0.0, Ollama |
| API docs | Springdoc OpenAPI 3.2.0 |
| Frontend | React 19, React Router 7, Vite 8 |
| UI | Bootstrap 5 |
| Công cụ frontend | npm, Oxlint |

Repo không ghim phiên bản Node.js hoặc npm trong `package.json`.

## Cấu trúc dự án

```text
medibook/
├── backend/
│   ├── src/main/java/com/medibook/backend/
│   │   ├── config/
│   │   ├── controller/
│   │   ├── dto/
│   │   ├── entity/
│   │   ├── repository/
│   │   └── service/
│   ├── src/main/resources/
│   ├── src/test/java/
│   ├── pom.xml
│   ├── mvnw
│   └── mvnw.cmd
├── database/
│   └── data.sql
├── docs-report/
│   ├── 01-chuc-nang.md
│   ├── 02-thiet-ke.md
│   ├── 03-cau-truc.md
│   └── 04-giao-dien-va-ket-luan.md
├── docs/
│   └── HUONG_DAN_CHAY_VA_KIEM_TRA.md
└── frontend/
    ├── src/api/
    ├── src/components/
    ├── src/pages/
    ├── .env.example
    └── package.json
```

## Yêu cầu môi trường

- JDK 17.
- Maven không bắt buộc cài riêng; backend có Maven Wrapper.
- MySQL Server.
- Node.js và npm.
- Ollama nếu muốn dùng trợ lý AI.
- Ngrok nếu muốn thử SePay webhook từ máy local.

## Chuẩn bị database

### Database cho cách chạy thường dùng

Ví dụ tạo database `medibook_test`:

```powershell
mysql -u <GIA_TRI_CUA_BAN> -p -e "CREATE DATABASE IF NOT EXISTS medibook_test CHARACTER SET utf8mb4;"
```

```bash
mysql -u "<GIA_TRI_CUA_BAN>" -p -e "CREATE DATABASE IF NOT EXISTS medibook_test CHARACTER SET utf8mb4;"
```

Backend cấu hình `spring.jpa.hibernate.ddl-auto=update`. Khi chạy backend, Hibernate tạo hoặc cập nhật schema.

### Database dữ liệu mẫu

`database/data.sql` được ghi chú dùng thủ công cho database `medibook_demo`, không phải cơ chế nạp tự động của Spring.

```powershell
mysql --default-character-set=utf8mb4 -u <GIA_TRI_CUA_BAN> -p medibook_demo < database\data.sql
```

```bash
mysql --default-character-set=utf8mb4 -u "<GIA_TRI_CUA_BAN>" -p medibook_demo < database/data.sql
```

Chỉ nạp vào database `medibook_demo` còn trống. Không nạp vào database có dữ liệu thật.

## Cách chạy thường dùng

Thực hiện từ thư mục gốc repo.

### Terminal 1 - Backend

Sao chép hoặc cấu hình `backend/src/main/resources/application.properties` từ `application-example.properties`. Sau đó đặt biến môi trường trong terminal backend.

```powershell
cd backend
$env:SPRING_DATASOURCE_URL = "jdbc:mysql://localhost:3306/medibook_test"
$env:MEDIBOOK_DB_USERNAME = "<GIA_TRI_CUA_BAN>"
$env:MEDIBOOK_DB_PASSWORD = "<GIA_TRI_CUA_BAN>"
$env:MEDIBOOK_JWT_SECRET = "<GIA_TRI_CUA_BAN>"
$env:MEDIBOOK_AI_ENABLED = "true"
$env:MEDIBOOK_MAIL_ENABLED = "true"
$env:MEDIBOOK_MAIL_USERNAME = "<GIA_TRI_CUA_BAN>"
$env:MEDIBOOK_MAIL_APP_PASSWORD = "<GIA_TRI_CUA_BAN>"
$env:MEDIBOOK_VNPAY_TMN_CODE = "<GIA_TRI_CUA_BAN>"
$env:MEDIBOOK_VNPAY_HASH_SECRET = "<GIA_TRI_CUA_BAN>"
.\mvnw.cmd spring-boot:run
```

Các biến mail và VNPay chỉ cần đặt khi muốn dùng tính năng tương ứng.

Tương đương Linux/macOS:

```bash
cd backend
export SPRING_DATASOURCE_URL="jdbc:mysql://localhost:3306/medibook_test"
export MEDIBOOK_DB_USERNAME="<GIA_TRI_CUA_BAN>"
export MEDIBOOK_DB_PASSWORD="<GIA_TRI_CUA_BAN>"
export MEDIBOOK_JWT_SECRET="<GIA_TRI_CUA_BAN>"
export MEDIBOOK_AI_ENABLED="true"
export MEDIBOOK_MAIL_ENABLED="true"
export MEDIBOOK_MAIL_USERNAME="<GIA_TRI_CUA_BAN>"
export MEDIBOOK_MAIL_APP_PASSWORD="<GIA_TRI_CUA_BAN>"
export MEDIBOOK_VNPAY_TMN_CODE="<GIA_TRI_CUA_BAN>"
export MEDIBOOK_VNPAY_HASH_SECRET="<GIA_TRI_CUA_BAN>"
./mvnw spring-boot:run
```

Backend mặc định chạy tại `http://localhost:8080`. Xác nhận khởi động thành công khi log Spring Boot không còn báo lỗi và ghi `Started BackendApplication`.

### Terminal 2 - Frontend

```powershell
cd frontend
Copy-Item .\.env.example .\.env
npm install
npm run dev
```

Tương đương Linux/macOS:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Mở `http://localhost:5173`. Nếu đăng nhập Google được dùng, thay placeholder trong `frontend/.env` bằng Google Web Client ID.

### Terminal 3 - Ollama

```powershell
ollama serve
```

Terminal kiểm tra cục bộ:

```powershell
curl http://localhost:11434/api/version
```

Lệnh tương đương Linux/macOS:

```bash
curl http://localhost:11434/api/version
```

Ứng dụng dùng model `qwen2.5:3b`. Cấu hình hiện tại đặt `pull-model-strategy=never`, nên model phải được tải sẵn.

### Terminal 4 - SePay webhook

Mở trang mô phỏng giao dịch SePay:

```text
https://my.sepay.vn/testmode/transaction/simulate
```

Mở tunnel tới backend:

```powershell
ngrok http 8080
```

Sau đó cấu hình webhook SePay trỏ tới URL ngrok công khai cộng với `/api/payments/sepay/webhook`. Không commit URL tunnel hoặc API key vào repo.

## Cấu hình backend

Mẫu cấu hình: [backend/src/main/resources/application-example.properties](backend/src/main/resources/application-example.properties).

| Nhóm | Thuộc tính/biến | Mặc định trong mẫu | Hành vi khi thiếu |
|---|---|---|---|
| Database | `SPRING_DATASOURCE_URL`, `MEDIBOOK_DB_USERNAME`, `MEDIBOOK_DB_PASSWORD` | URL `jdbc:mysql://localhost:3306/medibook`, username `root`, password rỗng | Backend không kết nối được database |
| JWT | `MEDIBOOK_JWT_SECRET`, `app.jwt.expiration-ms` | Secret rỗng; thời hạn `86400000` ms | Thiếu secret có thể làm xác thực không khởi động đúng |
| Google | `GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_ID` | Rỗng | Đăng nhập Google không dùng được |
| Admin khởi tạo | `MEDIBOOK_ADMIN_EMAIL`, `MEDIBOOK_ADMIN_PASSWORD` | Rỗng | Không tạo tài khoản admin mới |
| Seed | `MEDIBOOK_SEED_ENABLED=false`, `MEDIBOOK_SEED_PASSWORD` | Tắt; password rỗng | Không seed dữ liệu bằng `DataSeeder` |
| Email | `MEDIBOOK_MAIL_ENABLED=false`, `MEDIBOOK_MAIL_USERNAME`, `MEDIBOOK_MAIL_APP_PASSWORD` | Tắt; username/password rỗng | Không gửi thông báo email |
| VNPay | `MEDIBOOK_VNPAY_TMN_CODE`, `MEDIBOOK_VNPAY_HASH_SECRET` | Rỗng | Tạo thanh toán VNPay không khả dụng |
| SePay | `SEPAY_PAYMENT_ENABLED=false`, `SEPAY_PAYMENT_AMOUNT=100000`, `SEPAY_PAYMENT_EXPIRE_MINUTES=15` | Tắt; số tiền cọc `100000`; hạn `15` phút | Thanh toán SePay không khả dụng |
| SePay receiver | `SEPAY_RECEIVER_ACCOUNT`, `SEPAY_RECEIVER_GATEWAY` | Rỗng | Không tạo hướng dẫn chuyển khoản hợp lệ |
| SePay webhook | `SEPAY_WEBHOOK_ENABLED=false`, `SEPAY_WEBHOOK_API_KEY` | Tắt; key rỗng | Webhook SePay không xử lý |
| AI | `MEDIBOOK_AI_ENABLED=false`, Ollama `http://localhost:11434` | Tắt | Trợ lý báo chưa khả dụng |

## Cấu hình frontend

Tạo `frontend/.env` từ `frontend/.env.example`:

```text
VITE_GOOGLE_CLIENT_ID=<GIA_TRI_CUA_BAN>
```

Frontend không có biến backend khác trong `.env.example`. Các API hiện được khai báo trực tiếp tới `http://localhost:8080/api`.

## Tài khoản dùng thử

Danh sách email trong `database/data.sql` gồm:

- Quản trị viên: `quantri@example.com`.
- Bác sĩ: email `minhan.bs@example.com` đến `ducviet.bs@example.com`, ví dụ `minhan.bs@example.com`.
- Bệnh nhân: email `hoangnam.patient@example.com` đến `dieumy.patient@example.com`, ví dụ `hoangnam.patient@example.com`.

Mật khẩu tài khoản dùng thử không được ghi rõ dưới dạng văn bản thường trong `database/data.sql`; không suy ra hoặc phục hồi mật khẩu từ hash.

**Mật khẩu dùng thử: [CẦN BỔ SUNG: mật khẩu tài khoản dùng thử]**

## API chính

| Nhóm | Đường dẫn | Quyền |
|---|---|---|
| Xác thực | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google` | Công khai |
| Tài khoản hiện tại | `GET /api/auth/me` | Đã đăng nhập |
| Hồ sơ bệnh nhân | `GET/PUT /api/patients/me` | Bệnh nhân |
| Chuyên khoa/bác sĩ | `GET /api/specialties`, `GET /api/doctors` | Công khai |
| Chuyên khoa/bác sĩ | `POST/PUT/DELETE /api/specialties/**`, `/api/doctors/**` | Quản trị viên |
| Khung giờ | `GET /api/appointment-slots` | Công khai |
| Khung giờ | `POST/PUT/DELETE /api/appointment-slots/**` | Quản trị viên |
| Lịch của tôi | `GET /api/appointments/me`, `POST /api/appointments` | Bệnh nhân |
| Hủy lịch | `POST /api/appointments/{appointmentId}/cancel` | Bệnh nhân |
| Lịch bác sĩ | `GET /api/doctor/appointments` | Bác sĩ |
| Xác nhận/hoàn thành | `POST /api/doctor/appointments/{appointmentId}/confirm`, `/complete` | Bác sĩ |
| Quản trị lịch | `GET /api/admin/appointments`, `POST /api/admin/appointments/{appointmentId}/confirm` | Quản trị viên |
| Dashboard | `GET /api/admin/dashboard/summary` | Quản trị viên |
| VNPay | `POST /api/payments/vnpay/appointments/{appointmentId}` | Bệnh nhân |
| VNPay IPN | `GET /api/payments/vnpay/ipn`, `GET /ipn` | Callback công khai |
| SePay | `POST /api/payments/sepay/appointments/{appointmentId}` | Bệnh nhân |
| SePay webhook | `POST /api/payments/sepay/webhook` | Công khai, xác thực bằng API key |
| Trợ lý AI | `POST /api/ai/chat` | Đã đăng nhập |

Swagger cho phép truy cập công khai các đường dẫn `/swagger-ui/**`, `/swagger-ui.html` và `/v3/api-docs/**`.

## Luồng thanh toán

### VNPay

1. Bệnh nhân tạo lịch ở trạng thái `PENDING_PAYMENT`.
2. Frontend yêu cầu backend tạo URL VNPay.
3. Backend tạo chữ ký VNPay và trả URL Sandbox.
4. VNPay gọi IPN; backend xác minh chữ ký và cập nhật giao dịch.
5. Giao dịch hợp lệ chuyển sang `SUCCESS`; lịch chuyển sang `PENDING`, chờ bác sĩ/quản trị viên xác nhận.

Cấu hình cần có: `MEDIBOOK_VNPAY_TMN_CODE`, `MEDIBOOK_VNPAY_HASH_SECRET`, URL Sandbox và return URL frontend.

### SePay

1. Backend tạo giao dịch SePay và mã tham chiếu.
2. Frontend hiển thị hướng dẫn chuyển khoản.
3. SePay gọi webhook khi mô phỏng giao dịch thành công.
4. Backend xác thực webhook bằng `Authorization: Apikey ...`, đối chiếu dữ liệu rồi cập nhật giao dịch.

Cấu hình cần có: `SEPAY_PAYMENT_ENABLED=true`, tài khoản ngân hàng/gateway nhận tiền, số tiền, thời hạn, webhook bật và API key webhook.

### Hết hạn

Giao dịch/lịch chưa thanh toán có thể hết hạn sau 15 phút. Tác vụ nền kiểm tra mỗi phút, hủy lịch hết hạn và mở lại khung giờ.

## Kiểm thử

Backend:

```powershell
cd backend
.\mvnw.cmd test
```

Linux/macOS:

```bash
cd backend
./mvnw test
```

Frontend không khai báo script test tự động trong `frontend/package.json`. Có thể kiểm tra cú pháp/đóng gói bằng:

```powershell
cd frontend
npm run lint
npm run build
```

## Lỗi thường gặp

| Dấu hiệu | Cách xử lý |
|---|---|
| Cổng `8080` hoặc `5173` bị chiếm | Dừng tiến trình đang dùng cổng; frontend phải ở `5173` vì CORS chỉ cho origin này |
| Backend không kết nối MySQL | Kiểm tra MySQL đang chạy, database đã tạo, username/password và `SPRING_DATASOURCE_URL` |
| Trình duyệt báo CORS | Giữ frontend tại `http://localhost:5173` và backend tại `http://localhost:8080` |
| Thiếu biến môi trường | Kiểm tra JWT, database, mail/VNPay/SePay/Ollama theo tính năng đang thử |
| Trợ lý báo chưa khả dụng | Bật `MEDIBOOK_AI_ENABLED=true`; kiểm tra Ollama tại `11434`; tải model `qwen2.5:3b` |
| `curl http://localhost:11434/api/version` không phản hồi | Chạy `ollama serve` trong terminal riêng |
| Email không gửi | Kiểm tra SMTP, username, App Password và `MEDIBOOK_MAIL_ENABLED=true` |
| VNPay không tạo URL | Kiểm tra TMN code, hash secret và URL Sandbox |
| SePay webhook không nhận | Kiểm tra ngrok đang chạy, webhook URL, `SEPAY_WEBHOOK_ENABLED=true` và API key |

## Bảo mật

- Không commit JWT secret, mật khẩu MySQL, Gmail App Password, Google Client secret, VNPay credentials hoặc SePay API key.
- Chỉ dùng placeholder `<GIA_TRI_CUA_BAN>` trong tài liệu và gửi khóa thật qua kênh riêng cho người được phép.
- Không nạp dữ liệu mẫu hoặc chạy seed trên database có dữ liệu thật.
- Không đưa hash mật khẩu, SQL seed hoặc khóa thật vào tài liệu.
