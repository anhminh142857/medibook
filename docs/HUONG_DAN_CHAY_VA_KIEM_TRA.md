# Hướng dẫn chạy và kiểm tra MediBook

## 1. Giới thiệu

MediBook là website đặt lịch khám bệnh, có các vai trò bệnh nhân, bác sĩ và quản trị viên.
Ứng dụng gồm backend Spring Boot cung cấp API và frontend React/Vite.
Người dùng có thể xem bác sĩ, đặt lịch, theo dõi lịch hẹn; quản trị viên quản lý danh mục và lịch.
Backend hỗ trợ đăng nhập Google, thanh toán VNPay/SePay, email thông báo và trợ lý AI dùng Ollama.

## 2. Yêu cầu môi trường

- Java: repo ghim Java 17 trong `backend/pom.xml`.
- Maven Wrapper: có `backend/mvnw` và `backend/mvnw.cmd`; Maven Wrapper ghim Maven 3.10.0.
- MySQL: `database/data.sql` ghi chú MySQL 8.0; nên dùng MySQL 8.0.
- Node.js/npm: `frontend/package.json` không khai báo `engines` hoặc phiên bản npm; không ghim.

## 3. Cấu trúc thư mục

- `backend/`: ứng dụng Spring Boot. Mã Java nằm ở `src/main/java/com/medibook/backend/`, chia thành `config`, `controller`, `dto`, `entity`, `repository`, `service`; cấu hình mẫu nằm trong `src/main/resources/`.
- `frontend/`: ứng dụng React/Vite; trang ở `src/pages/`, gọi API qua `src/api/`.
- `database/`: `data.sql`, bộ dữ liệu mẫu để nạp thủ công.
- `docs-report/`: các tài liệu báo cáo hiện có, liệt kê ở mục 9.

## 4. Chuẩn bị database

1. Tạo database MySQL rỗng. Mẫu backend trỏ tới `medibook`; file dữ liệu mẫu dành riêng cho `medibook_demo`.

   PowerShell:
   ```powershell
   $env:MEDIBOOK_DB_USERNAME = "<GIA_TRI_CUA_BAN>"
   mysql -u $env:MEDIBOOK_DB_USERNAME -p -e "CREATE DATABASE medibook_demo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   ```
   Linux/macOS:
   ```bash
   export MEDIBOOK_DB_USERNAME="<GIA_TRI_CUA_BAN>"
   mysql -u "$MEDIBOOK_DB_USERNAME" -p -e "CREATE DATABASE medibook_demo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   ```

2. Cấu hình backend kết nối `medibook_demo` (xem mục 5), rồi chạy backend một lần. `spring.jpa.hibernate.ddl-auto=update` trong cấu hình mẫu để Hibernate tạo/cập nhật schema.
3. Dừng backend sau khi schema được tạo. Nạp `database/data.sql` thủ công, chỉ trên database `medibook_demo` còn trống. File này không được cấu hình để tự nạp khi ứng dụng khởi động.

   PowerShell, chạy từ thư mục gốc repo:
   ```powershell
   cmd /c "mysql --default-character-set=utf8mb4 -u %MEDIBOOK_DB_USERNAME% -p medibook_demo < database\data.sql"
   ```
   Linux/macOS, chạy từ thư mục gốc repo:
   ```bash
   mysql --default-character-set=utf8mb4 -u "$MEDIBOOK_DB_USERNAME" -p medibook_demo < database/data.sql
   ```

4. Khởi động backend lại. `DataInitializer` tự tạo các vai trò còn thiếu; `DataSeeder` là một cơ chế riêng, mặc định tắt và không thay thế việc nạp `data.sql`.

## 5. Cấu hình backend

Tạo cấu hình cục bộ từ `backend/src/main/resources/application-example.properties`. Không commit file cấu hình cục bộ hoặc các giá trị bí mật.

PowerShell:
```powershell
Copy-Item .\backend\src\main\resources\application-example.properties .\backend\src\main\resources\application.properties
$env:MEDIBOOK_DB_USERNAME = "<GIA_TRI_CUA_BAN>"
$env:MEDIBOOK_DB_PASSWORD = "<GIA_TRI_CUA_BAN>"
$env:MEDIBOOK_JWT_SECRET = "<GIA_TRI_CUA_BAN>"
```
Linux/macOS:
```bash
cp backend/src/main/resources/application-example.properties backend/src/main/resources/application.properties
export MEDIBOOK_DB_USERNAME="<GIA_TRI_CUA_BAN>"
export MEDIBOOK_DB_PASSWORD="<GIA_TRI_CUA_BAN>"
export MEDIBOOK_JWT_SECRET="<GIA_TRI_CUA_BAN>"
```

Điền các biến/thuộc tính trong cùng terminal dùng để chạy backend:

| Nhóm | Thuộc tính/biến và mặc định trong mẫu | Bắt buộc, tác động khi bỏ trống |
|---|---|---|
| Database | `spring.datasource.url` mặc định `jdbc:mysql://localhost:3306/medibook`; `MEDIBOOK_DB_USERNAME` mặc định `root`; `MEDIBOOK_DB_PASSWORD` không có mặc định | Kết nối database là bắt buộc. Sai URL/tài khoản hoặc thiếu mật khẩu làm backend không kết nối được. Đổi tên database trong URL thành `medibook_demo` khi nạp bộ dữ liệu mẫu. |
| JWT | `MEDIBOOK_JWT_SECRET` không có mặc định; `app.jwt.expiration-ms=86400000` (24 giờ) | Secret là bắt buộc để tạo dịch vụ JWT; thiếu sẽ làm backend không khởi động đúng. |
| Google | `GOOGLE_CLIENT_ID` mặc định rỗng cho backend; `VITE_GOOGLE_CLIENT_ID` trong `frontend/.env.example` là giá trị mẫu cần thay | Tùy chọn. Nếu thiếu/sai, đăng nhập Google không dùng được; đăng nhập email/mật khẩu vẫn có. Cần cấu hình cùng một Google Web Client ID ở cả hai phía. |
| Admin khởi tạo | `MEDIBOOK_ADMIN_EMAIL` và `MEDIBOOK_ADMIN_PASSWORD`, mặc định rỗng | Tùy chọn. Để trống thì `AdminInitializer` không tạo admin. Mật khẩu phải có ít nhất 12 ký tự và không quá 72 byte UTF-8. Nếu email đã tồn tại, trình khởi tạo không đổi mật khẩu/vai trò. |
| Seed bằng ứng dụng | `MEDIBOOK_SEED_ENABLED=false`, `MEDIBOOK_SEED_PASSWORD` mặc định rỗng | Tùy chọn, mặc định không tạo dữ liệu. Nếu bật, chỉ chạy trên database `medibook_demo`; cần mật khẩu seed từ 12 ký tự trở lên và tối đa 72 byte UTF-8. |
| Email | `app.mail.enabled=false`; `spring.mail.host=smtp.gmail.com`, `spring.mail.port=587`; `MEDIBOOK_MAIL_USERNAME` và `MEDIBOOK_MAIL_APP_PASSWORD` mặc định rỗng | Tùy chọn. Khi chưa bật hoặc thiếu thông tin SMTP, thông báo email không gửi được; nghiệp vụ vẫn tiếp tục khi gửi mail thất bại. Bật `MEDIBOOK_MAIL_ENABLED=true` và điền tài khoản/App Password của Gmail. |
| VNPay | `MEDIBOOK_VNPAY_TMN_CODE` và `MEDIBOOK_VNPAY_HASH_SECRET` mặc định rỗng; URL mặc định là VNPay Sandbox; return URL mặc định `http://localhost:5173/payment/vnpay-return`; hạn 15 phút | Tùy chọn cho ứng dụng, bắt buộc để thanh toán VNPay. Thiếu mã/secret hợp lệ thì tạo thanh toán không khả dụng. Mẫu chỉ chấp nhận URL Sandbox. |
| SePay | `SEPAY_PAYMENT_ENABLED=false`; `SEPAY_PAYMENT_AMOUNT=100000`; `SEPAY_PAYMENT_EXPIRE_MINUTES=15`; `SEPAY_RECEIVER_ACCOUNT` và `SEPAY_RECEIVER_GATEWAY` rỗng; webhook `SEPAY_WEBHOOK_ENABLED=false`, `SEPAY_WEBHOOK_API_KEY` rỗng | Tùy chọn. Thanh toán yêu cầu bật cờ và điền số tiền, tài khoản nhận, ngân hàng/gateway hợp lệ. Webhook cần bật riêng và có API key; nếu chưa cấu hình, thanh toán/webhook trả về không khả dụng. |
| AI/Ollama | `MEDIBOOK_AI_ENABLED=false`; `spring.ai.ollama.base-url=http://localhost:11434`; model `qwen2.5:3b`; tự tải model bị tắt (`init.pull-model-strategy=never`) | Tùy chọn. Khi tắt hoặc Ollama/model không sẵn sàng, trợ lý không dùng được và báo chưa khả dụng. |

Mẫu đang cấu hình `spring.jpa.hibernate.ddl-auto=update`, `spring.jpa.show-sql=true`, cổng `8080`. `app.sepay.payment-amount` cũng là giá trị tiền cọc mà service VNPay đọc.

## 6. Chạy backend

1. Đảm bảo MySQL đang chạy, cấu hình mẫu đã được sao chép và các biến bắt buộc ở mục 5 đã đặt.
2. Tại thư mục gốc repo:

   PowerShell:
   ```powershell
   Set-Location .\backend
   .\mvnw.cmd spring-boot:run
   ```
   Linux/macOS:
   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```

3. Cổng mặc định là `8080`. Backend đã khởi động khi log Spring Boot báo `Started BackendApplication` và không thoát do lỗi.
4. Swagger UI: `http://localhost:8080/swagger-ui/index.html`. `SecurityConfig` cho phép `/swagger-ui/**`, `/swagger-ui.html` và `/v3/api-docs/**`.

## 7. Chạy frontend

1. Từ thư mục gốc, tạo `frontend/.env` từ `.env.example`, rồi thay giá trị mẫu bằng Google Web Client ID nếu cần đăng nhập Google.
2. Cài thư viện và khởi động Vite:

   PowerShell:
   ```powershell
   Set-Location .\frontend
   Copy-Item .\.env.example .\.env
   npm install
   npm run dev -- --host localhost --port 5173 --strictPort
   ```
   Linux/macOS:
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev -- --host localhost --port 5173 --strictPort
   ```

3. Mở `http://localhost:5173`. Vite mặc định dùng cổng 5173; lệnh trên yêu cầu đúng cổng đó.
4. Các API frontend hiện gọi trực tiếp `http://localhost:8080/api`. `SecurityConfig` chỉ cho CORS origin `http://localhost:5173`; không dùng `127.0.0.1` hoặc cổng frontend khác nếu chưa thay đổi cấu hình CORS.

## 8. Tài khoản dùng thử

Các email dưới đây có trong `database/data.sql`. Repo không cung cấp mật khẩu dạng văn bản thường ở file dữ liệu này; mật khẩu: **[CẦN BỔ SUNG: mật khẩu tài khoản dùng thử]**. Hãy xin thông tin đăng nhập từ người nộp bài/giảng viên, không suy ra mật khẩu từ dữ liệu đã băm.

- Quản trị viên: `quantri@example.com`.
- Bác sĩ: `minhan.bs@example.com`, `thubinh.bs@example.com`, `quoccuong.bs@example.com`, `ngocdung.bs@example.com`, `giahuy.bs@example.com`, `thanhha.bs@example.com`, `duckhang.bs@example.com`, `thaolinh.bs@example.com`, `anhminh.bs@example.com`, `kimngan.bs@example.com`, `tuanphong.bs@example.com`, `myquyen.bs@example.com`, `thanhson.bs@example.com`, `hoaithuong.bs@example.com`, `vietlong.bs@example.com`, `baotram.bs@example.com`, `hainam.bs@example.com`, `phuonguyen.bs@example.com`, `khanhvan.bs@example.com`, `ducviet.bs@example.com`.
- Bệnh nhân: `hoangnam.patient@example.com`, `ngoclan.patient@example.com`, `minhhuy.patient@example.com`, `thuyduong.patient@example.com`, `giabao.patient@example.com`, `mylinh.patient@example.com`, `quockhanh.patient@example.com`, `thanhtam.patient@example.com`, `anhtuan.patient@example.com`, `khanhchi.patient@example.com`, `ducthinh.patient@example.com`, `baongoc.patient@example.com`, `nhatminh.patient@example.com`, `thuha.patient@example.com`, `tiendat.patient@example.com`, `haiyen.patient@example.com`, `vanphuc.patient@example.com`, `thiquynh.patient@example.com`, `thanhcong.patient@example.com`, `dieumy.patient@example.com`.

## 9. Đối chiếu yêu cầu của đề với đồ án

| Yêu cầu | Nơi kiểm tra trong repo | Cách kiểm tra nhanh |
|---|---|---|
| Đăng nhập Gmail hoặc Facebook | Google: `backend/.../controller/AuthController.java`, `service/GoogleAuthService.java`; frontend `components/GoogleLoginButton.jsx`. Không thấy luồng Facebook trong mã đăng nhập đã kiểm tra. | Cấu hình Google Client ID ở backend/frontend, thử nút Google; đồng thời thử đăng nhập email/mật khẩu. |
| Phân quyền tối thiểu 3 nhóm | `backend/.../config/SecurityConfig.java`, `config/DataInitializer.java`; vai trò `ROLE_ADMIN`, `ROLE_DOCTOR`, `ROLE_PATIENT`. | Đăng nhập với mỗi vai trò và thử mở trang/chức năng không thuộc vai trò đó. |
| Thanh toán online VNPay hoặc Momo | `backend/.../controller/VnpayPaymentController.java`, `service/VnpayPaymentService.java`; frontend `src/api/vnpayPaymentApi.js`. Có thêm SePay; không thấy Momo. | Tạo lịch bệnh nhân và chọn VNPay Sandbox; cần thông tin Sandbox hợp lệ. |
| Làm việc với database qua Spring Data JPA | `backend/pom.xml`; các repository trong `backend/src/main/java/com/medibook/backend/repository/`. | Xem các repository kế thừa `JpaRepository`, thử danh sách bác sĩ/lịch hẹn qua giao diện. |
| Gửi email bằng Spring Mail | `backend/pom.xml`, `service/EmailNotificationService.java`, cấu hình `spring.mail.*`. | Bật cấu hình Gmail SMTP, thực hiện nghiệp vụ phát sinh thông báo và kiểm tra hộp thư. |
| Frontend và backend riêng | Thư mục `frontend/`, `backend/`; `frontend/package.json`, `backend/pom.xml`. | Chạy Vite và Spring Boot ở hai terminal riêng. |
| Tối thiểu khoảng 10 màn hình | `frontend/src/pages/`: `Home.jsx`, `Specialties.jsx`, `Doctors.jsx`, `Login.jsx`, `Register.jsx`, `Booking.jsx`, `MyAppointments.jsx`, `Profile.jsx`, `VnpayReturn.jsx`, `DoctorDashboard.jsx`, `DoctorAppointments.jsx`, `AdminDashboard.jsx`, `AdminAppointments.jsx`, `AdminDoctors.jsx`, `AdminSpecialties.jsx`, `AdminAppointmentSlots.jsx`. | Duyệt các route trong `frontend/src/App.jsx`; có 16 trang trong thư mục pages. |
| Báo cáo đầy đủ | `docs-report/01-chuc-nang.md`, `02-thiet-ke.md`, `03-cau-truc.md`, `04-giao-dien-va-ket-luan.md`. | Mở bốn tài liệu trong `docs-report/` để đối chiếu nội dung báo cáo. |
| Source code tổ chức tốt | `backend/src/main/java/com/medibook/backend/` gồm `config`, `controller`, `dto`, `entity`, `repository`, `service`. | Duyệt package và lần theo một API từ controller qua service tới repository/entity. |
| Điểm cộng: AI, seminar (Spring AI/Ollama) | `backend/pom.xml`, `service/AiAssistantService.java`, `controller/AiAssistantController.java`, cấu hình Ollama trong `application-example.properties`; frontend `components/AiAssistant.jsx`. | Bật AI, chạy Ollama với model cấu hình rồi gửi câu hỏi trong giao diện. |

## 10. Kịch bản kiểm tra theo vai trò

Thực hiện sau khi database có dữ liệu và đã có thông tin đăng nhập. Tài khoản mẫu không có mật khẩu văn bản được xác nhận trong file SQL.

- Khách:
  1. Mở trang chủ `/` và kiểm tra danh sách/bảng giới thiệu.
  2. Mở `/specialties` và `/doctors`, xem danh mục công khai.
  3. Mở `/register`, tạo tài khoản bệnh nhân; sau đó đăng nhập tại `/login`.
  4. Thử mở `/booking`; hệ thống yêu cầu đăng nhập và vai trò bệnh nhân.
- Bệnh nhân:
  1. Đăng nhập, mở `/profile`, xem/cập nhật hồ sơ.
  2. Mở `/doctors` hoặc `/booking`, chọn bác sĩ và khung giờ còn trống, xác nhận đặt lịch.
  3. Mở `/my-appointments`, kiểm tra trạng thái; chọn VNPay hoặc SePay để thanh toán. Bước thanh toán cần cấu hình cổng tương ứng.
  4. Quay lại danh sách lịch hẹn, kiểm tra trạng thái và thử hủy khi hệ thống cho phép. Thông báo email cần cấu hình SMTP.
- Bác sĩ:
  1. Quản trị viên phải liên kết tài khoản với hồ sơ bác sĩ trước; nếu vừa liên kết, đăng xuất rồi đăng nhập lại.
  2. Mở `/doctor` và `/doctor/appointments`, kiểm tra danh sách lịch được giao.
  3. Xác nhận lịch đủ điều kiện; kiểm tra chức năng hoàn thành lịch sau khi giờ khám kết thúc.
  4. Thông báo email phát sinh khi xác nhận/hoàn thành chỉ gửi được khi SMTP được bật.
- Quản trị viên:
  1. Mở `/admin`, kiểm tra dashboard.
  2. Vào `/admin/specialties`, `/admin/doctors` để quản lý danh mục và bác sĩ.
  3. Vào `/admin/appointment-slots` để quản lý khung giờ.
  4. Vào `/admin/appointments` để kiểm tra lịch/thanh toán và xác nhận lịch đủ điều kiện; email cần cấu hình SMTP.

## 11. Tính năng cần dịch vụ bên ngoài

- Google: cần Google Web Client ID ở `GOOGLE_CLIENT_ID` (backend) và `VITE_GOOGLE_CLIENT_ID` (`frontend/.env`). Thiếu thì đăng nhập Google không dùng được; đăng nhập thường vẫn hoạt động.
- VNPay Sandbox: cần `MEDIBOOK_VNPAY_TMN_CODE` và `MEDIBOOK_VNPAY_HASH_SECRET` hợp lệ, return URL frontend và cấu hình Sandbox. Thiếu thông tin thì tạo thanh toán VNPay báo chưa cấu hình/không khả dụng.
- SePay: cần bật `SEPAY_PAYMENT_ENABLED`, khai báo `SEPAY_PAYMENT_AMOUNT`, `SEPAY_RECEIVER_ACCOUNT`, `SEPAY_RECEIVER_GATEWAY`; nhận webhook cần bật `SEPAY_WEBHOOK_ENABLED` và đặt `SEPAY_WEBHOOK_API_KEY`. Chưa cấu hình thì thanh toán/webhook trả về chưa khả dụng.
- Gmail SMTP: bật `MEDIBOOK_MAIL_ENABLED=true`, khai báo `MEDIBOOK_MAIL_USERNAME` và `MEDIBOOK_MAIL_APP_PASSWORD`. Nếu tắt/thiếu cấu hình, email không được gửi; lỗi gửi email không hủy nghiệp vụ.
- Ollama: cần Ollama chạy tại `http://localhost:11434` và model `qwen2.5:3b` sẵn có. Bật `MEDIBOOK_AI_ENABLED=true`; mẫu không tự tải model. Khi AI tắt, Ollama không chạy hoặc model chưa sẵn sàng, trợ lý trả thông báo “Trợ lý hiện chưa khả dụng”.

## 12. Chạy kiểm thử

- Backend: tại thư mục `backend`, chạy `.\mvnw.cmd test` (Linux/macOS: `./mvnw test`).
- Frontend: `frontend/package.json` không có script test tự động; hiện có `dev`, `build`, `lint`, `preview`.

## 13. Lỗi thường gặp

| Dấu hiệu | Cách xử lý |
|---|---|
| Cổng 8080 hoặc 5173 đã được dùng; backend không khởi động hoặc Vite báo cổng bận | Dừng ứng dụng đang chiếm cổng hoặc giải phóng cổng. Frontend cần chạy tại 5173 do CORS chỉ cho phép `http://localhost:5173`; lệnh Vite có `--strictPort` để báo lỗi thay vì đổi cổng âm thầm. |
| Backend báo lỗi kết nối MySQL | Kiểm tra MySQL đang chạy, database đã tạo, URL/database name, username/password và quyền truy cập. Với `data.sql`, dùng `medibook_demo`; bảo đảm schema được Hibernate tạo trước khi nạp. |
| Trình duyệt báo CORS hoặc API không truy cập được | Giữ frontend ở `http://localhost:5173`, backend ở `http://localhost:8080`; frontend gọi địa chỉ API cố định `localhost:8080`. CORS không cho `127.0.0.1` hay origin khác. |
| Backend thiếu biến cấu hình hoặc không khởi động | Đối chiếu biến bắt buộc trong mục 5, đặc biệt thông tin kết nối database và `MEDIBOOK_JWT_SECRET`; đặt biến trong đúng terminal trước khi chạy. Không dùng giá trị bí mật thật trong tài liệu hoặc repo. |
| Trợ lý AI báo chưa khả dụng | Kiểm tra `MEDIBOOK_AI_ENABLED=true`, Ollama đang chạy đúng địa chỉ và model `qwen2.5:3b` đã có sẵn; cấu hình mẫu đặt chiến lược tự tải model là `never`. |
| Ollama chạy nhưng báo thiếu model | Tải model được cấu hình (`qwen2.5:3b`) vào Ollama trước khi thử lại; ứng dụng không tự tải model theo cấu hình hiện tại. |
| Google, thanh toán hoặc email không hoạt động | Kiểm tra riêng các thông tin/biến ở mục 5 và mục 11; các tích hợp này tùy chọn và không hoạt động với placeholder chưa thay thế. |

## 14. Lưu ý bảo mật

- Tuyệt đối không commit khóa API, mật khẩu, token, App Password hoặc cấu hình chứa thông tin xác thực thật.
- Chỉ dùng placeholder `<GIA_TRI_CUA_BAN>` trong tài liệu; gửi riêng các khóa cần để chạy thử cho giảng viên qua kênh an toàn.
- Không chia sẻ hay đưa hash mật khẩu vào tài liệu; không chạy script dữ liệu trên database có dữ liệu thật.
