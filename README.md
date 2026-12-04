# MediBook

MediBook là hệ thống đặt lịch khám bệnh trực tuyến, gồm đặt lịch, thanh toán cọc, quản lý lịch của bác sĩ và quản trị. Dự án tách frontend React/Vite và backend Spring Boot, sử dụng MySQL.

## Mục lục

- [Tính năng](#tính-năng)
- [Kiến trúc](#kiến-trúc)
- [Công nghệ](#công-nghệ)
- [Cấu trúc dự án](#cấu-trúc-dự-án)
- [Cài đặt và chạy local](#cài-đặt-và-chạy-local)
- [Cấu hình](#cấu-hình)
- [Lấy cấu hình và key riêng](#lấy-cấu-hình-và-key-riêng)
- [Tài khoản demo](#tài-khoản-demo)
- [API chính](#api-chính)
- [Luồng nghiệp vụ](#luồng-nghiệp-vụ)
- [Thanh toán](#thanh-toán)
- [Cơ sở dữ liệu](#cơ-sở-dữ-liệu)
- [Kiểm thử](#kiểm-thử)
- [Triển khai](#triển-khai)
- [Hạn chế và hướng phát triển](#hạn-chế-và-hướng-phát-triển)
- [License và tác giả](#license-và-tác-giả)

## Tính năng

### Bệnh nhân

- Xem danh sách bác sĩ và chuyên khoa.
- Đặt lịch với khung giờ còn trống.
- Thanh toán cọc qua VNPay hoặc SePay.
- Xem lịch hẹn, hồ sơ và trạng thái thanh toán.
- Hủy lịch khi đáp ứng điều kiện của hệ thống.

### Bác sĩ

- Xem lịch khám của hồ sơ bác sĩ đã liên kết với tài khoản.
- Xác nhận lịch đã thanh toán hợp lệ.
- Hoàn thành lịch đã xác nhận sau giờ kết thúc khám.

### Quản trị viên

- Xem dashboard tổng quan và thống kê.
- Quản lý chuyên khoa, bác sĩ và khung giờ: tạo, sửa, xóa.
- Liên kết tài khoản với hồ sơ bác sĩ.
- Xem và xác nhận lịch hẹn.

## Kiến trúc

```text
Trình duyệt
    │
    ├── React + Vite
    │      └── REST API
    │
    └── Spring Boot
           ├── Controllers
           ├── Services
           ├── Repositories (Spring Data JPA)
           └── MySQL
```

Các module backend chính gồm xác thực, bác sĩ, chuyên khoa, khung giờ, lịch hẹn, hồ sơ bệnh nhân, thanh toán VNPay/SePay và trợ lý AI. Các API frontend hiện dùng địa chỉ backend `http://localhost:8080`; cấu hình CORS backend cho phép frontend tại `http://localhost:5173`. Luồng thanh toán: frontend → backend → VNPay/SePay → callback/webhook → cập nhật trạng thái giao dịch và lịch hẹn.

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Backend | Java 17, Spring Boot 4.1.2, Maven |
| API và dữ liệu | Spring Web MVC, Spring Data JPA, Hibernate |
| Cơ sở dữ liệu | MySQL; phiên bản máy chủ không được ghim trong manifest |
| Xác thực | Spring Security, JWT với JJWT 0.12.6, Google login |
| Email | Spring Mail |
| Trợ lý AI | Spring AI 2.0.0, Ollama |
| API docs | Springdoc OpenAPI 3.2.0 |
| Frontend | React `^19.3.1`, React Router `^7.18.5`, Vite `^8.3.6` |
| Thư viện frontend | Bootstrap `^5.3.8`, Axios `^1.21.0` |
| Công cụ frontend | npm; oxlint `^1.90.0` |

Maven Wrapper trong repository dùng Maven 3.10.0. Phiên bản Node.js và npm không được khai báo cố định trong manifest.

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
│   └── mvnw.cmd
├── database/
│   └── data.sql
├── frontend/
│   ├── src/api/
│   ├── src/components/
│   ├── src/pages/
│   ├── package.json
│   └── package-lock.json
├── start-demo.bat
└── start-demo.ps1
```

Các file cấu hình chính: [backend/pom.xml](backend/pom.xml), [frontend/package.json](frontend/package.json), [frontend/vite.config.js](frontend/vite.config.js) và [backend/src/main/resources/application-example.properties](backend/src/main/resources/application-example.properties).

## Cài đặt và chạy local
 "Tùy chọn: import dữ liệu mẫu từ database/data.sql vào database bạn tạo".
### Yêu cầu

- JDK 17.
- MySQL Server.
- Node.js và npm.
- Không cần cài Maven riêng nếu dùng Maven Wrapper đi kèm.

### 1. Tạo database

Cấu hình hiện tại của backend dùng database `medibook_demo`. Có thể tạo database trước khi chạy ứng dụng:

```sql
CREATE DATABASE medibook_demo CHARACTER SET utf8mb4;
```

Cấu hình JPA hiện đặt `spring.jpa.hibernate.ddl-auto=update`, do đó Hibernate cập nhật schema khi ứng dụng khởi động.

### 2. Import dữ liệu mẫu (tùy chọn)

Nếu muốn có dữ liệu mẫu (bác sĩ, khung giờ, tài khoản demo), import file `database/data.sql` vào database vừa tạo:

- Dùng MySQL Workbench: mở file → Run SQL Script.
- Hoặc dùng lệnh: `mysql -u <user> -p <database_name> < database/data.sql`

Lưu ý: nếu dùng tên database khác `medibook_test`, sửa `spring.datasource.url` trong `application.properties` cho khớp.

### 3. Cấu hình backend

Điền thông tin MySQL và các cấu hình cần dùng theo môi trường trong `backend/src/main/resources/application.properties`. Mẫu cấu hình có tại [backend/src/main/resources/application-example.properties](backend/src/main/resources/application-example.properties).

Không đưa mật khẩu, JWT secret, API key hoặc thông tin cổng thanh toán vào mã nguồn hay kho Git.

### 4. Chạy backend

Trong PowerShell:

```powershell
Set-Location .\backend
.\mvnw.cmd spring-boot:run
```

Backend mặc định chạy tại `http://localhost:8080`.

### 5. Chạy frontend

Mở cửa sổ terminal riêng:

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

Vite mặc định phục vụ ứng dụng tại `http://localhost:5173`. Backend hiện cấu hình CORS cho origin này.

### 6. Chạy trợ lý AI hoặc tích hợp ngoài

Các tính năng Google login, email, Ollama, VNPay và SePay cần cấu hình dịch vụ tương ứng. Chúng không được xác nhận hoạt động chỉ bằng việc khởi chạy frontend và backend.

## Cấu hình

Tên dưới đây là các property hoặc biến môi trường mà source tham chiếu. Giá trị mẫu có chủ ý để trống hoặc dùng placeholder; hãy điền theo môi trường của bạn.

| Cấu hình | Mục đích |
|---|---|
| `spring.datasource.url` | Địa chỉ MySQL; giá trị URL trong cấu hình hiện tại trỏ tới `localhost:3306/medibook_demo`. |
| `spring.datasource.username`, `spring.datasource.password` | Tài khoản kết nối MySQL; điền theo môi trường của bạn. |
| `app.jwt.secret`, `app.jwt.expiration-ms` | Ký và thời hạn JWT; cần cấu hình phù hợp, không dùng secret trong tài liệu. |
| `MEDIBOOK_ADMIN_EMAIL`, `MEDIBOOK_ADMIN_PASSWORD` | Tùy chọn khởi tạo tài khoản admin khi email chưa tồn tại. Mật khẩu do bạn tự đặt; code yêu cầu tối thiểu 12 ký tự. |
| `MEDIBOOK_SEED_ENABLED`, `MEDIBOOK_SEED_PASSWORD` | Bật/tắt dữ liệu demo và đặt mật khẩu seed. Mặc định seed tắt; seeder chỉ cho phép database `medibook_demo`. |

## Lấy cấu hình và key riêng

Mỗi người chạy dự án cần tự đăng ký và lấy key/config riêng cho các dịch vụ ngoài. KHÔNG dùng chung key, KHÔNG commit key vào Git.

### VNPay (sandbox)
- Đăng ký tài khoản merchant sandbox tại https://sandbox.vnpayment.vn/devreg/
- Lấy `TmnCode` và `HashSecret` từ trang merchant.
- Điền vào `app.vnpay.tmn-code` và `app.vnpay.hash-secret` trong `application.properties`.
- `app.vnpay.pay-url` dùng URL sandbox VNPay cung cấp.
- `app.vnpay.return-url` trỏ về `http://localhost:5173/payment/vnpay-return`.

### SePay (sandbox)
- Đăng ký tài khoản SePay và tạo ứng dụng/webhook.
- Lấy `receiver-account` (số tài khoản nhận), `receiver-gateway` (tên ngân hàng), và `webhook-api-key`.
- Điền vào các biến `app.sepay.*` trong `application.properties`.
- Bật `app.sepay.webhook-enabled=true` và cấu hình webhook URL trỏ về backend (ví dụ qua ngrok nếu chạy local).

### Google login
- Tạo OAuth 2.0 Client ID tại Google Cloud Console.
- Lấy `Client ID` và điền vào `app.google.client-id` (backend) và `VITE_GOOGLE_CLIENT_ID` (frontend `.env`).
- Cấu hình Authorized JavaScript origins và redirect URIs theo hướng dẫn Google.
- Nếu dùng Google login, tạo file `frontend/.env` từ `frontend/.env.example` và điền `VITE_GOOGLE_CLIENT_ID`.

### Email (SMTP)
- Dùng Gmail App Password hoặc SMTP provider khác.
- Điền `spring.mail.username`, `spring.mail.password`, `spring.mail.host`, `spring.mail.port`.
- Bật `app.mail.enabled=true`.

### Ollama (AI)
- Cài Ollama cục bộ, chạy model mong muốn.
- Điền `spring.ai.ollama.*` theo hướng dẫn Ollama.
- Bật `app.ai.enabled=true`.

Lưu ý chung: tất cả key/secret chỉ đặt trong file `.env` hoặc biến môi trường, không commit lên Git. File `.env.example` (nếu có) liệt kê tên biến cần điền.

## Tài khoản demo
(1, 'Quản trị viên Demo', 'quantri@example.com', '0900000001', '1985-01-10', 'OTHER', 'Hà Nội', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:00:00'),
(2, 'BS. Nguyễn Minh An', 'minhan.bs@example.com', '0901000001', '1978-03-12', 'MALE', 'Hà Nội', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:01:00'),
(3, 'BS. Trần Thu Bình', 'thubinh.bs@example.com', '0901000002', '1982-07-24', 'FEMALE', 'Đà Nẵng', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:02:00'),
(4, 'BS. Lê Quốc Cường', 'quoccuong.bs@example.com', '0901000003', '1975-11-05', 'MALE', 'TP. Hồ Chí Minh', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:03:00'),
Không liệt kê email hoặc tên đăng nhập demo trong README này vì nội dung [database/data.sql](database/data.sql) chưa được kiểm tra. Source có cơ chế seed tùy chọn; khi bật, mật khẩu seed phải do người chạy tự đặt qua `MEDIBOOK_SEED_PASSWORD`.

**Mật khẩu do bạn tự đặt khi khởi tạo.**
123123123123

## API chính

Quyền truy cập được kiểm soát ở backend bằng Spring Security và role. Các route `GET` danh sách chuyên khoa, bác sĩ và khung giờ là công khai; các thao tác quản trị cần `ROLE_ADMIN`.

### Xác thực và hồ sơ

| Phương thức | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| `POST` | `/api/auth/register` | Công khai | Đăng ký bệnh nhân |
| `POST` | `/api/auth/login` | Công khai | Đăng nhập bằng email và mật khẩu |
| `POST` | `/api/auth/google` | Công khai | Đăng nhập bằng Google credential |
| `GET` | `/api/auth/me` | Đã đăng nhập | Lấy tài khoản hiện hành |
| `GET` | `/api/patients/me` | Bệnh nhân | Xem hồ sơ |
| `PUT` | `/api/patients/me` | Bệnh nhân | Cập nhật hồ sơ |

### Chuyên khoa, bác sĩ và khung giờ

| Phương thức | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/specialties` | Công khai | Danh sách chuyên khoa |
| `POST` | `/api/specialties` | Admin | Tạo chuyên khoa |
| `PUT` | `/api/specialties/{id}` | Admin | Cập nhật chuyên khoa |
| `DELETE` | `/api/specialties/{id}` | Admin | Xóa chuyên khoa |
| `GET` | `/api/doctors` | Công khai | Danh sách bác sĩ |
| `POST` | `/api/doctors` | Admin | Tạo hồ sơ bác sĩ |
| `PUT` | `/api/doctors/{id}` | Admin | Cập nhật hồ sơ bác sĩ |
| `DELETE` | `/api/doctors/{id}` | Admin | Xóa bác sĩ theo điều kiện nghiệp vụ |
| `POST` | `/api/admin/doctors/{doctorId}/account` | Admin | Liên kết tài khoản với hồ sơ bác sĩ |
| `GET` | `/api/appointment-slots` | Công khai | Danh sách khung giờ |
| `POST` | `/api/appointment-slots` | Admin | Tạo khung giờ |
| `PUT` | `/api/appointment-slots/{id}` | Admin | Cập nhật khung giờ |
| `DELETE` | `/api/appointment-slots/{id}` | Admin | Xóa khung giờ theo điều kiện nghiệp vụ |

Các controller hiện có endpoint lấy danh sách nhưng không có endpoint `GET` riêng để lấy một chuyên khoa, bác sĩ hoặc khung giờ theo ID.

### Lịch hẹn và quản trị

| Phương thức | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/appointments/me` | Bệnh nhân | Xem lịch của mình |
| `POST` | `/api/appointments` | Bệnh nhân | Đặt lịch với `slotId` |
| `POST` | `/api/appointments/{appointmentId}/cancel` | Bệnh nhân | Hủy lịch của mình nếu đủ điều kiện |
| `GET` | `/api/doctor/appointments` | Bác sĩ | Xem lịch thuộc hồ sơ đã liên kết |
| `POST` | `/api/doctor/appointments/{appointmentId}/confirm` | Bác sĩ | Xác nhận lịch |
| `POST` | `/api/doctor/appointments/{appointmentId}/complete` | Bác sĩ | Hoàn thành lịch |
| `GET` | `/api/admin/appointments` | Admin | Xem lịch, hỗ trợ phân trang và bộ lọc |
| `POST` | `/api/admin/appointments/{appointmentId}/confirm` | Admin | Xác nhận lịch |
| `GET` | `/api/admin/dashboard/summary` | Admin | Lấy thống kê; nhận `from` và `to` tùy chọn |

### Thanh toán và trợ lý

| Phương thức | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| `POST` | `/api/payments/vnpay/appointments/{appointmentId}` | Bệnh nhân sở hữu lịch | Tạo giao dịch và URL VNPay |
| `GET` | `/api/payments/vnpay/ipn` | VNPay callback | Xác minh IPN và cập nhật giao dịch |
| `GET` | `/ipn` | VNPay callback | Route IPN thay thế |
| `POST` | `/api/payments/sepay/appointments/{appointmentId}` | Bệnh nhân sở hữu lịch | Tạo hoặc trả lại giao dịch SePay còn hiệu lực |
| `GET` | `/api/payments/sepay/appointments/{appointmentId}` | Bệnh nhân sở hữu lịch | Xem giao dịch của lịch |
| `GET` | `/api/payments/sepay/transactions/{paymentId}` | Bệnh nhân sở hữu lịch | Xem giao dịch |
| `POST` | `/api/payments/sepay/webhook` | SePay, cần API key hợp lệ | Nhận và xử lý webhook |
| `POST` | `/api/ai/chat` | Đã đăng nhập | Gửi câu hỏi cho trợ lý |

Swagger/OpenAPI được khai báo trong backend; các đường dẫn `/swagger-ui/**` và `/v3/api-docs/**` được cho phép trong cấu hình security.

## Luồng nghiệp vụ

### Đặt và xử lý lịch

1. Bệnh nhân chọn bác sĩ và khung giờ còn trống trong tương lai.
2. Backend tạo lịch ở trạng thái `PENDING_PAYMENT` và chuyển khung giờ sang `BOOKED`.
3. Bệnh nhân thanh toán cọc qua VNPay hoặc SePay.
4. Khi nhận xác nhận thanh toán hợp lệ, giao dịch chuyển sang `SUCCESS` và lịch chuyển sang `PENDING`.
5. Bác sĩ hoặc admin xác nhận lịch; lịch chuyển sang `CONFIRMED`.
6. Bác sĩ có thể hoàn thành lịch sau khi thời gian khám kết thúc; lịch chuyển sang `COMPLETED`.
7. Lịch chưa thanh toán đủ điều kiện có thể tự hết hạn: tác vụ nền kiểm tra mỗi phút, hủy lịch hết hạn và mở lại khung giờ.

Bệnh nhân chỉ hủy được lịch khi thỏa các điều kiện về trạng thái, thời gian và giao dịch thanh toán. Hệ thống không tự xử lý hoàn tiền.

### Tạo khung giờ

Admin tạo khung giờ gắn với bác sĩ. Backend kiểm tra ngày/giờ, giờ bắt đầu trong tương lai và không chồng lấn với khung giờ khác của cùng bác sĩ.

## Thanh toán

### VNPay

- Backend tạo URL có chữ ký cho VNPay.
- Code giới hạn URL cổng thanh toán ở VNPay Sandbox.
- VNPay gọi IPN; backend xác minh chữ ký, mã tham chiếu và số tiền trước khi cập nhật giao dịch.
- Trang frontend trả về không thay thế kết quả xác minh backend.
- Cần tự cấu hình merchant code, hash secret và return URL cho môi trường phù hợp.

### SePay

- Frontend hiển thị hướng dẫn chuyển khoản và mã tham chiếu do backend tạo.
- Webhook được xác thực bằng header `Authorization: Apikey ...`.
- Backend đối chiếu thông tin người nhận, chiều tiền, số tiền, mã tham chiếu và dữ liệu giao dịch trước khi cập nhật trạng thái.
- Cần cấu hình tài khoản nhận, ngân hàng, số tiền, thời hạn và webhook; không đưa API key vào tài liệu.
- Chỉ trạng thái giao dịch mới được cập nhật tự động; lịch sau đó chờ bác sĩ hoặc admin xác nhận.

Trạng thái giao dịch được khai báo gồm `PENDING`, `SUCCESS` và `FAILED`. Không có quy trình hoàn tiền trong các controller thanh toán hiện có.

## Cơ sở dữ liệu

Các entity JPA mô tả những bảng chính sau:

| Bảng | Mục đích |
|---|---|
| `users` | Tài khoản bệnh nhân, bác sĩ hoặc admin |
| `roles` | Các vai trò |
| `user_roles` | Liên kết tài khoản và vai trò |
| `specialties` | Chuyên khoa |
| `doctors` | Hồ sơ bác sĩ, có liên kết tùy chọn tới tài khoản |
| `appointment_slots` | Khung giờ của bác sĩ |
| `appointments` | Lịch hẹn, bệnh nhân, bác sĩ, khung giờ và trạng thái |
| `payment_transactions` | Giao dịch thanh toán và trạng thái |
| `sepay_webhook_events` | Dấu vết xử lý webhook SePay |

Bệnh nhân là tài khoản `User` có role phù hợp; không có entity `Patient` riêng. `payment_transactions.appointment_id` liên kết với lịch hẹn. `sepay_webhook_events` lưu `payment_id` dưới dạng trường dữ liệu, không khai báo quan hệ JPA tới giao dịch thanh toán.

Schema được Hibernate cập nhật theo cấu hình `ddl-auto=update`. Phiên bản MySQL server không được chỉ định trong manifest.

## Kiểm thử

Backend có test cho lịch hẹn, khung giờ, bác sĩ, chuyên khoa, dashboard, SePay, VNPay, hồ sơ bệnh nhân và controller quản trị. Chạy test backend từ thư mục `backend`:

```powershell
.\mvnw.cmd test
```

Frontend hiện khai báo các script `dev`, `build`, `lint` và `preview` trong [frontend/package.json](frontend/package.json); không có script test frontend.

```powershell
npm run lint
npm run build
```

Các lệnh trên là hướng dẫn; test, build và tích hợp dịch vụ ngoài chưa được chạy trong quá trình soạn bản xem trước này.

## Triển khai

Repository chưa có Dockerfile hoặc Docker Compose được phát hiện. Chưa có cấu hình triển khai production được xác nhận. VNPay Sandbox, webhook SePay, SMTP, Google login và Ollama cần được cấu hình riêng trước khi demo hoặc triển khai.

## Hạn chế và hướng phát triển

- Chưa thấy API hoặc luồng khôi phục/đặt lại mật khẩu.
- Chưa thấy API hoàn tiền.
- Các API chuyên khoa, bác sĩ và khung giờ chưa có endpoint lấy riêng một bản ghi theo ID.
- Frontend chưa khai báo script test.
- Chưa xác minh tích hợp thật với VNPay, SePay, SMTP, Google hoặc Ollama.
- Chưa có cấu hình triển khai production được xác nhận trong repository.

## License và tác giả

Repository chưa có file license được tìm thấy. **License: chưa cấu hình.** Tác giả chưa được khai báo trong metadata manifest đã kiểm tra.


### Cài đặt môi trường lần đầu
Chạy các lệnh sau một lần để cài dependencies và import dữ liệu:
```powershell
cd frontend; npm ci; cd ..
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS medibook_demo CHARACTER SET utf8mb4;"
mysql -u root -p medibook_demo < database/data.sql
cd backend; .\mvnw.cmd -q -DskipTests package; cd ..
cd frontend; npm run build; cd ..
```

### Chạy hằng ngày
Sau khi môi trường sẵn sàng, chỉ cần:
```powershell
.\start-demo.bat
```


Giai đoạn 1: cài môi trường (làm 1 lần)
Mở PowerShell trong thư mục gốc dự án, chạy lần lượt:

powershell
# 1. Kiểm tra công cụ đã cài
java -version
mvn -v
node -v
npm -v
mysql --version

# 2. Cài dependencies frontend
cd frontend
npm ci
cd ..

# 3. Tạo database (nếu chưa có)
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS medibook_demo CHARACTER SET utf8mb4;"

# 4. Import dữ liệu mẫu
mysql -u root -p medibook_demo < database/data.sql

# 5. Kiểm tra backend build được
cd backend
.\mvnw.cmd -q -DskipTests package
cd ..

# 6. Kiểm tra frontend build được
cd frontend
npm run build
cd ..
Nếu tất cả các lệnh trên chạy không lỗi, môi trường đã sẵn sàng.

Giai đoạn 2: chạy hằng ngày
Sau khi giai đoạn 1 xong, mỗi lần mở máy chỉ cần:

powershell
.\start-demo.bat
Script sẽ tự khởi động backend và frontend. Không cần chạy lại npm ci hay import SQL trừ khi bạn đổi code frontend hoặc muốn reset dữ liệu.



Cách dùng 
Mở PowerShell ở thư mục gốc dự án.
Chạy:

powershell
.\setup.ps1
Nếu PowerShell chặn script (lỗi "execution policy"), chạy lệnh này một lần trước:

powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
Rồi chạy lại .\setup.ps1.












