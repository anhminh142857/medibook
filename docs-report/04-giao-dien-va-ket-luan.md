# PHẦN D. GIAO DIỆN (Chương 4)

Danh sách dưới đây dựa trên routing trong [`App.jsx`](C:/Users/142857/Documents/GitHub/medibook/frontend/src/App.jsx) và nội dung các trang React. Khi một trang có cùng route nhưng hiển thị khác theo đăng nhập, mình tách rõ các trạng thái đó.

## D1. Giao diện khách: khách chưa đăng nhập và bệnh nhân

| Màn hình, route | Vai trò | File React | Thành phần và hành động / API | Trạng thái đáng chụp và quy tắc hiển thị |
|---|---|---|---|---|
| Trang chủ `/` — khách | Khách chưa đăng nhập | [Home.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Home.jsx) | Hero giới thiệu, nút Đặt lịch/Tìm bác sĩ, card chuyên khoa và bác sĩ. Gọi `GET /api/doctors`, `GET /api/specialties`; card dẫn sang `/doctors` hoặc `/booking?doctorId=...`. | Đang tải; lỗi kèm nút thử lại; danh mục rỗng; nội dung hướng dẫn đặt lịch. CTA đặt lịch dẫn vào route được bảo vệ. |
| Trang chủ `/` — bệnh nhân | Bệnh nhân | [Home.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Home.jsx) | Lời chào, nút Đặt lịch, tối đa ba lịch sắp tới, chuyên khoa/bác sĩ nổi bật. Gọi API danh mục và `GET /api/appointments/me`. | Có/không có lịch sắp tới; lỗi tải lịch hoặc danh mục; card hiển thị trạng thái lịch. |
| Danh sách chuyên khoa `/specialties` | Khách, bệnh nhân | [Specialties.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Specialties.jsx) | Ô tìm theo tên, nút tải lại, các `SpecialtyCard`; gọi `GET /api/specialties`. Nút card dẫn `/doctors?specialtyId=...`. | Đang tải, lỗi, không có dữ liệu hoặc không có kết quả lọc. |
| Danh sách bác sĩ `/doctors` | Khách, bệnh nhân | [Doctors.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Doctors.jsx) | Tìm tên, lọc chuyên khoa, xóa lọc, tải lại, `DoctorCard`; gọi `GET /api/doctors`, `GET /api/specialties`. Card dẫn tới `/booking?doctorId=...`. | Đang tải, lỗi, danh sách rỗng, không có kết quả; thông báo nếu `specialtyId` trên URL không hợp lệ. |
| Đăng nhập `/login` | Khách; tài khoản đã đăng nhập có thể vào route nhưng điều hướng sau đăng nhập theo role | [Login.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Login.jsx), [GoogleLoginButton.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/components/GoogleLoginButton.jsx) | Form email/mật khẩu, nút hiện/ẩn mật khẩu, Google Sign-In; gọi `POST /api/auth/login` hoặc `POST /api/auth/google`. Token và thông tin user được lưu trong `localStorage`. | Đang đăng nhập, lỗi xác thực, cảnh báo khi thiếu cấu hình Google. Sau đăng nhập điều hướng theo role hoặc đường dẫn trước đó. |
| Đăng ký `/register` | Khách | [Register.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Register.jsx) | Form họ tên, email, mật khẩu, nhập lại mật khẩu, điện thoại tùy chọn; gọi `POST /api/auth/register`. | Mật khẩu nhập lại không khớp, đang xử lý, lỗi API, đăng ký thành công và liên kết sang đăng nhập. |
| Đặt lịch `/booking` | Bệnh nhân | [Booking.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Booking.jsx) | Chọn bác sĩ, ngày, tải lại slot, chọn slot và xác nhận bằng hộp thoại trình duyệt; gọi `GET /api/doctors`, `GET /api/appointment-slots`, `POST /api/appointments`. Khi thành công chuyển đến `/my-appointments?payment={id}`. | Chưa chọn bác sĩ, không có slot, slot đã đặt/đã qua giờ, lỗi tải/đặt, hộp thoại xác nhận, đang đặt. Slot `BOOKED` hiển thị “Đã có người đặt” thay vì nút đặt; slot không còn tương lai bị vô hiệu hóa. |
| Lịch hẹn của tôi `/my-appointments` | Bệnh nhân | [MyAppointments.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/MyAppointments.jsx), [SepayPaymentPanel.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/components/SepayPaymentPanel.jsx) | Tabs Sắp tới/Đã hoàn thành/Đã hủy/Tất cả; bảng trạng thái lịch và thanh toán; mở panel thanh toán; hủy lịch qua xác nhận. Gọi `GET /api/appointments/me`, `GET /api/payments/sepay/appointments/{id}`, `POST /api/appointments/{id}/cancel`; panel gọi API tạo thanh toán VNPay/SePay. | Đang tải, rỗng, lỗi, thành công khi hủy, lỗi hủy, giao dịch chờ/thành công/thất bại/hết hạn/cần rà soát. Nút hủy chỉ hiện khi điều kiện frontend cho phép; nút thanh toán/chi tiết mở panel theo lịch. |
| Hồ sơ `/profile` | Bệnh nhân | [Profile.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/Profile.jsx) | Thông tin tài khoản, tóm tắt số lịch, form chỉnh sửa họ tên/điện thoại/ngày sinh/giới tính/địa chỉ; email chỉ đọc. Gọi `GET/PUT /api/patients/me` và `GET /api/appointments/me`. | Đang tải, lỗi tải/lưu, lưu thành công, lỗi validation. Chế độ xem và chế độ sửa có nút riêng; ngày sinh không vượt ngày hiện tại. |
| Kết quả VNPay `/payment/vnpay-return` | Bệnh nhân | [VnpayReturn.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/VnpayReturn.jsx) | Hiển thị kết quả, mã tham chiếu, nút quay về lịch hẹn và nút thử lại khi cần. Đọc ID từ `sessionStorage`, gọi `GET /api/payments/sepay/appointments/{id}` để kiểm tra giao dịch; polling định kỳ tối đa 30 giây. | Đang kiểm tra, chờ, thành công, thất bại/hủy, timeout, thiếu thông tin phiên, không thể xác minh, thành công nhưng cần phòng khám rà soát. Mã VNPay trên URL chỉ được hiển thị cùng với kết quả kiểm tra backend. |

### D2. Giao diện quản trị: bác sĩ và admin

| Màn hình, route | Vai trò | File React | Thành phần và hành động / API | Trạng thái đáng chụp và quy tắc hiển thị |
|---|---|---|---|---|
| Dashboard bác sĩ `/doctor` | Bác sĩ | [DoctorDashboard.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/DoctorDashboard.jsx) | Thẻ đếm lịch hôm nay/chờ xác nhận/đã xác nhận/đã hoàn thành; timeline lịch hôm nay và danh sách tối đa năm lịch sắp tới. Gọi `GET /api/doctor/appointments`. | Đang tải, lỗi và thử lại, lịch hôm nay rỗng, lịch sắp tới rỗng, cảnh báo response thiếu ngày/giờ. Thẻ dẫn đến lịch đã lọc. |
| Lịch khám bác sĩ `/doctor/appointments` | Bác sĩ | [DoctorAppointments.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/DoctorAppointments.jsx) | Tabs trạng thái, lọc ngày, bảng lịch và thanh toán; xác nhận/hoàn thành qua hộp thoại xác nhận. Gọi `GET /api/doctor/appointments`, `POST /api/doctor/appointments/{id}/confirm`, `POST /api/doctor/appointments/{id}/complete`. | Loading, rỗng, lỗi, thành công. Nút xác nhận chỉ hiện cho lịch `PENDING`, bị khóa nếu chưa thanh toán thành công; nút hoàn thành chỉ hiện cho `CONFIRMED` và bị khóa trước giờ kết thúc. |
| Dashboard admin `/admin` | Admin | [AdminDashboard.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/AdminDashboard.jsx) | Thẻ tổng bác sĩ/chuyên khoa/slot trống và đã đặt/tiền cọc; chọn khoảng thống kê 7/30/90 ngày; biểu đồ cột lịch theo ngày, thanh tiền theo cổng, bảng top bác sĩ và lịch gần đây. Gọi `GET /api/doctors`, `GET /api/specialties`, `GET /api/appointment-slots`, `GET /api/admin/dashboard/summary`. | Loading/lỗi; không có lịch, payment hoặc bác sĩ; dữ liệu thống kê không đủ; retry. Biểu đồ được dựng bằng giao diện trong React, không thấy thư viện chart trong component. |
| Quản lý chuyên khoa `/admin/specialties` | Admin | [AdminSpecialties.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/AdminSpecialties.jsx) | Form thêm/sửa tên và mô tả; tìm theo tên/mô tả; bảng và nút sửa/xóa. Gọi `GET/POST/PUT/DELETE /api/specialties`. | Loading, danh sách rỗng, không có kết quả, lỗi/thành công; xóa có hộp thoại xác nhận. |
| Quản lý bác sĩ `/admin/doctors` | Admin | [AdminDoctors.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/AdminDoctors.jsx) | Form họ tên/điện thoại/chuyên khoa/giới thiệu; tìm kiếm; bảng bác sĩ; panel liên kết tài khoản theo email. Gọi `GET/POST/PUT/DELETE /api/doctors`, `GET /api/specialties`, `POST /api/admin/doctors/{doctorId}/account`. | Chưa có chuyên khoa, danh sách rỗng, lỗi/thành công; xóa có hộp thoại xác nhận; panel liên kết có trạng thái lỗi/thành công. |
| Quản lý khung giờ `/admin/appointment-slots` | Admin | [AdminAppointmentSlots.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/AdminAppointmentSlots.jsx) | Form chọn bác sĩ/ngày/giờ; bảng, lọc bác sĩ/ngày/trạng thái và phân trang; sửa/xóa slot. Gọi `GET /api/doctors`, `GET/POST/PUT/DELETE /api/appointment-slots`. | Không có bác sĩ/slot, không có kết quả lọc, lỗi/thành công, xác nhận xóa. Nút sửa/xóa chỉ xuất hiện với slot `AVAILABLE`; slot `BOOKED` ghi nhận đang có lịch. |
| Quản lý lịch hẹn `/admin/appointments` | Admin | [AdminAppointments.jsx](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/AdminAppointments.jsx) | Tabs lịch cần xác nhận/trạng thái, lọc từ-ngày/đến-ngày/từ khóa, bảng phân trang, xác nhận lịch. Gọi `GET /api/admin/appointments` và `POST /api/admin/appointments/{id}/confirm`. | Loading, không có kết quả, lỗi/thành công, xác nhận bằng hộp thoại. Nút xác nhận bị khóa nếu backend trả `canConfirm=false`, kèm lý do. |

### D3. Thành phần phụ

- **404:** `NotFound` nằm trong [`App.jsx`](C:/Users/142857/Documents/GitHub/medibook/frontend/src/App.jsx), dùng cho route `*`; hiển thị thông báo không tìm thấy và nút về trang chủ.
- **Khung chat trợ lý:** [`AiAssistant.jsx`](C:/Users/142857/Documents/GitHub/medibook/frontend/src/components/AiAssistant.jsx) là component toàn ứng dụng, có nút mở/đóng, lời chào, gợi ý câu hỏi, textarea và trạng thái lỗi/loading. Khách thấy nút nhưng gửi câu hỏi cần token; khi đã đăng nhập, component chỉ hiện cho bệnh nhân, không hiện cho admin/bác sĩ.
- **Thanh điều hướng theo role:** [`Navbar.jsx`](C:/Users/142857/Documents/GitHub/medibook/frontend/src/components/Navbar.jsx) thay các liên kết theo khách, bệnh nhân, bác sĩ hoặc admin; có menu responsive, hồ sơ bệnh nhân, tên/vai trò và đăng xuất.
- **Panel thanh toán:** [`SepayPaymentPanel.jsx`](C:/Users/142857/Documents/GitHub/medibook/frontend/src/components/SepayPaymentPanel.jsx) được mở bên trong màn hình lịch hẹn; không phải route riêng.

### Danh sách ảnh cần chụp

Dùng tài khoản đúng role, không đưa thông tin đăng nhập vào báo cáo. Dữ liệu rỗng/lỗi chỉ chụp nếu có thể tái hiện trong môi trường được phép.

| STT | Tên hình gợi ý | Tài khoản cần đăng nhập | Bước thao tác |
|---:|---|---|---|
| 1 | Hình 4.1. Trang chủ dành cho khách | Không | Mở `/`. |
| 2 | Hình 4.2. Trang chủ bệnh nhân và lịch sắp tới | Bệnh nhân | Đăng nhập, mở `/`. |
| 3 | Hình 4.3. Danh sách chuyên khoa | Không hoặc bệnh nhân | Mở `/specialties`; thử ô tìm kiếm nếu cần. |
| 4 | Hình 4.4. Danh sách bác sĩ và bộ lọc | Không hoặc bệnh nhân | Mở `/doctors`; nhập từ khóa/chọn chuyên khoa. |
| 5 | Hình 4.5. Đăng nhập và Google Sign-In | Không | Mở `/login`; chụp cả trạng thái lỗi cấu hình Google nếu phù hợp. |
| 6 | Hình 4.6. Đăng ký tài khoản bệnh nhân | Không | Mở `/register`; chụp form và trạng thái validation/thành công nếu có. |
| 7 | Hình 4.7. Đặt lịch và lựa chọn khung giờ | Bệnh nhân | Mở `/booking`, chọn bác sĩ/ngày; chụp slot trống và slot đã đặt. |
| 8 | Hình 4.8. Lịch hẹn bệnh nhân | Bệnh nhân | Mở `/my-appointments`; chụp bảng/tabs hoặc trạng thái chưa có lịch. |
| 9 | Hình 4.9. Panel thanh toán SePay | Bệnh nhân | Trong lịch chờ thanh toán, mở “Thanh toán”, chọn SePay; chụp QR/hướng dẫn nếu dữ liệu cấu hình cho phép. |
| 10 | Hình 4.10. Panel chuyển tiếp VNPay | Bệnh nhân | Trong lịch chờ thanh toán, chọn VNPay và thao tác trong môi trường phù hợp; tránh chụp dữ liệu thanh toán nhạy cảm. |
| 11 | Hình 4.11. Hồ sơ bệnh nhân | Bệnh nhân | Mở `/profile`; chụp chế độ xem và chế độ chỉnh sửa. |
| 12 | Hình 4.12. Kết quả trả về từ VNPay | Bệnh nhân | Thực hiện luồng sandbox hoặc mở route với phiên giao dịch hợp lệ; chụp success/failure/timeout theo trạng thái thực tế. |
| 13 | Hình 4.13. Dashboard bác sĩ | Bác sĩ | Đăng nhập bác sĩ, mở `/doctor`. |
| 14 | Hình 4.14. Lịch khám và thao tác bác sĩ | Bác sĩ | Mở `/doctor/appointments`; lọc trạng thái/ngày, chụp nút xác nhận hoặc hoàn thành theo điều kiện. |
| 15 | Hình 4.15. Dashboard quản trị | Admin | Đăng nhập admin, mở `/admin`; chụp các thẻ và biểu đồ khi có dữ liệu. |
| 16 | Hình 4.16. Quản lý chuyên khoa | Admin | Mở `/admin/specialties`; chụp form/bảng và hộp thoại xóa nếu có thể tái hiện. |
| 17 | Hình 4.17. Quản lý bác sĩ và liên kết tài khoản | Admin | Mở `/admin/doctors`; mở panel liên kết tài khoản. |
| 18 | Hình 4.18. Quản lý khung giờ | Admin | Mở `/admin/appointment-slots`; chụp form, bộ lọc và trạng thái slot. |
| 19 | Hình 4.19. Quản lý lịch hẹn admin | Admin | Mở `/admin/appointments`; chụp bộ lọc, bảng và trạng thái xác nhận. |
| 20 | Hình 4.20. Trang không tìm thấy | Không | Mở đường dẫn không khớp route. |
| 21 | Hình 4.21. Khung chat trợ lý MediBook | Khách hoặc bệnh nhân | Mở nút trợ lý; chụp lời chào/gợi ý, rồi chụp kết quả hỏi đáp nếu backend AI sẵn sàng. |
| 22 | Hình 4.22. Thanh điều hướng theo vai trò | Khách, bệnh nhân, bác sĩ, admin | Chụp navbar ở từng trạng thái đăng nhập/role; không để lộ email cá nhân nếu không cần. |

# PHẦN E. EMAIL, THANH TOÁN, AI

## E1. Email hệ thống

Các email gửi cho **bệnh nhân**; `EmailNotificationService` chỉ gửi khi mail được bật trong cấu hình, và gửi sau commit nếu đang trong transaction.

| Sự kiện | Nội dung chính |
|---|---|
| Thanh toán thành công / lịch được tạo thành công | Mã lịch, bác sĩ, ngày/giờ, trạng thái chờ xác nhận và hướng dẫn theo dõi. Được gọi khi callback xác nhận thanh toán cập nhật lịch. |
| Bệnh nhân hủy lịch | Mã lịch, bác sĩ, ngày/giờ, trạng thái đã hủy và thông báo slot có thể được đặt lại. |
| Bác sĩ hoặc admin xác nhận lịch | Mã lịch, bác sĩ, thời gian khám và trạng thái đã xác nhận. |
| Bác sĩ hoàn thành lịch | Mã lịch, bác sĩ, thời gian khám và trạng thái hoàn thành. |
| Giữ chỗ hết hạn | Mã lịch và thông báo lịch hết hạn thanh toán, cần đặt lại slot. |

## E2. Thanh toán

### VNPay

1. Trong panel lịch chờ thanh toán, bệnh nhân chọn VNPay và bấm nút thanh toán.
2. Frontend gọi `POST /api/payments/vnpay/appointments/{appointmentId}`; backend tạo/lấy giao dịch đang hoạt động và trả payment URL.
3. Frontend lưu ID giao dịch/lịch vào `sessionStorage`, sau đó chuyển trình duyệt tới URL VNPay.
4. Sau khi quay lại, [`VnpayReturn.jsx`](C:/Users/142857/Documents/GitHub/medibook/frontend/src/pages/VnpayReturn.jsx) gọi API danh sách thanh toán SePay theo appointment ID (response bao gồm giao dịch của các provider trong logic hiện có), tìm đúng payment ID và kiểm tra provider là VNPay.
5. Trang hiển thị đang chờ/thành công/thất bại/hủy/timeout/không xác minh được; thử polling mỗi 3 giây, tối đa khoảng 30 giây. IPN backend mới là nguồn xác nhận trạng thái giao dịch.

Payment status trong entity là `PENDING`, `SUCCESS`, `FAILED`. Nếu thanh toán thành công nhưng lịch/giao dịch cần rà soát, UI cảnh báo liên hệ phòng khám; không tự xác nhận lịch hoặc hoàn tiền.

### SePay

1. Bệnh nhân mở thanh toán của lịch, chọn SePay và bấm thanh toán.
2. Frontend gọi `POST /api/payments/sepay/appointments/{appointmentId}`. Backend trả thông tin chuyển khoản, mã nội dung và hạn giao dịch.
3. Panel hiển thị ngân hàng/tài khoản nhận/số tiền/nội dung chuyển khoản, nút sao chép và QR nếu dữ liệu cần thiết có sẵn; có bộ đếm thời gian tham khảo.
4. Khi nhận webhook, backend kiểm tra API key và các thuộc tính giao dịch; panel tải lại và tự polling khoảng mỗi 8 giây khi có giao dịch pending hoạt động.
5. UI hiển thị `Chờ thanh toán`, `Đã thanh toán`, `Đã hết hạn`, `Thất bại` hoặc `Cần phòng khám kiểm tra`. Giao dịch sai số tiền, tài khoản/ngân hàng không khớp, có mã thanh toán không hợp lệ hoặc phát sinh trùng được xử lý theo nhánh tương ứng; trường hợp cần rà soát không cho tiếp tục thanh toán như giao dịch bình thường.

## E3. Trợ lý AI

- Frontend gửi **một câu hỏi hiện tại** bằng `POST http://localhost:8080/api/ai/chat`, kèm Bearer token.
- Backend dùng Spring AI `ChatClient.Builder`, dựng prompt hệ thống, truyền câu hỏi qua `.user(message.trim())`, rồi gọi Ollama. Không thấy phần đưa lịch sử chat, hồ sơ bệnh nhân hay dữ liệu database vào context.
- Có system prompt; mục đích giới hạn trợ lý vào hướng dẫn sử dụng MediBook, yêu cầu không bịa dữ liệu, không chẩn đoán/kê thuốc, không yêu cầu thông tin riêng và hướng dẫn liên hệ nhân viên y tế khi cần. Nội dung prompt không được chép vào báo cáo này.
- Giới hạn được thấy trong code: câu hỏi tối đa 1.000 ký tự; backend xử lý một yêu cầu đồng thời; model timeout 110 giây; frontend timeout 120 giây. Khi AI tắt/không khả dụng, đang xử lý câu khác hoặc lỗi kết nối, UI hiển thị thông báo.
- Hội thoại hiển thị trong state frontend; backend chỉ nhận câu hỏi hiện tại, không gửi toàn bộ message history trong request.

# PHẦN F. KIỂM THỬ

Có 18 class test backend. Mô tả sau dựa trên tên test và assertions trong mã; **không chạy test trong nhiệm vụ này**.

| Class test | Phạm vi kiểm tra |
|---|---|
| [BackendApplicationTests.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/BackendApplicationTests.java) | Kiểm tra Spring application context khởi động/tải được. |
| [PatientProfileControllerTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/controller/PatientProfileControllerTest.java) | Chặn non-patient và trả lỗi 400 với dữ liệu hồ sơ không hợp lệ. |
| [AdminDashboardSummaryControllerTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/controller/AdminDashboardSummaryControllerTest.java) | Chặn non-admin; kiểm tra ngày và khoảng ngày không hợp lệ. |
| [AdminAppointmentControllerTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/controller/AdminAppointmentControllerTest.java) | Chặn patient/doctor trên API admin; cho phép admin liệt kê lịch. |
| [AdminAppointmentQueryServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/AdminAppointmentQueryServiceTest.java) | Truyền bộ lọc/phân trang; điều kiện lịch có thể xác nhận dựa trạng thái, slot, thanh toán và review. |
| [AdminDashboardSummaryServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/AdminDashboardSummaryServiceTest.java) | Tổng hợp số lịch, payment, lịch theo ngày, top bác sĩ và lịch gần đây. |
| [AppointmentSlotServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/AppointmentSlotServiceTest.java) | Kiểm tra slot không tồn tại/không available, đã tham chiếu, thời gian sai/quá khứ/chồng lấn và xóa hợp lệ. |
| [AppointmentServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/AppointmentServiceTest.java) | Tạo lịch giữ slot; các trường hợp hủy bị từ chối và hủy khi đủ điều kiện. |
| [DoctorAppointmentServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/DoctorAppointmentServiceTest.java) | Quyền sở hữu bác sĩ, điều kiện thanh toán/xác nhận/hoàn thành và thời điểm kết thúc slot. |
| [DoctorServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/DoctorServiceTest.java) | Xóa bác sĩ không tồn tại, bác sĩ có lịch; xóa slot trước bác sĩ khi hợp lệ. |
| [PatientProfileServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/PatientProfileServiceTest.java) | Cập nhật hồ sơ không đổi email/role/mật khẩu; từ chối giá trị profile không hợp lệ. |
| [PendingPaymentHoldJobTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/PendingPaymentHoldJobTest.java) | Tự hủy hold quá hạn và giải phóng slot; bảo vệ giao dịch thành công, còn hiệu lực hoặc cần review. |
| [SepayPaymentServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/SepayPaymentServiceTest.java) | Tạo/tái sử dụng thanh toán SePay, quyền sở hữu, trạng thái lịch và truy vấn payment. |
| [SepayWebhookServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/SepayWebhookServiceTest.java) | Webhook hợp lệ, idempotency, fingerprint xung đột, sai tiền/receiver/bank, mã giao dịch và review. |
| [SpecialtyServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/SpecialtyServiceTest.java) | Xóa chuyên khoa không tồn tại/còn bác sĩ; xử lý ràng buộc DB và xóa hợp lệ. |
| [VnpayGatewayTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/VnpayGatewayTest.java) | URL VNPay, encoding, amount/signature; từ chối chữ ký bị sửa và query trùng. |
| [VnpayPaymentServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/VnpayPaymentServiceTest.java) | Tạo/tái sử dụng giao dịch, quyền sở hữu, trạng thái lịch, provider khác, giao dịch hết hạn và thiếu cấu hình. |
| [VnpayWebhookServiceTest.java](C:/Users/142857/Documents/GitHub/medibook/backend/src/test/java/com/medibook/backend/service/VnpayWebhookServiceTest.java) | Chữ ký, mã merchant, số tiền, giao dịch lặp, success/failure và trường hợp cần review. |

Không tìm thấy test/spec file frontend trong các pattern kiểm kê frontend; `package.json` cũng không khai báo script test. Vì vậy, theo file hiện có, **không thấy test frontend**.

# PHẦN G. KẾT LUẬN (Chương 5)

## G1. Hạn chế quan sát được

Chỉ kết luận trong phạm vi mã nguồn và cấu trúc đã kiểm tra:

- Không thấy luồng quên/khôi phục mật khẩu hoặc API đổi mật khẩu.
- Không thấy nghiệp vụ hoàn tiền; UI và prompt hướng dẫn liên hệ phòng khám khi giao dịch cần rà soát hoặc đã chuyển tiền sau khi lịch bị hủy.
- Không thấy test frontend; không thấy Dockerfile, Docker Compose, Bicep, Terraform hoặc workflow CI trong file inventory.
- Không thấy cấu hình Cloud/deployment được kiểm tra trong phần mã frontend/backend. Trạng thái triển khai thực tế **không xác định**.
- Cấu hình vận hành phụ thuộc các khóa môi trường cho DB, JWT, Google, SMTP, VNPay, SePay và AI; giá trị thực tế không được đọc nên khả năng chạy các tích hợp đó trong môi trường cụ thể **không xác định**.
- Hỗ trợ VNPay trong cấu hình được kiểm tra giới hạn vào sandbox.
- Đăng nhập Google và gửi email là hai cấu hình riêng; có đăng nhập Google không đồng nghĩa email đã được bật.
- Tài khoản bác sĩ phải được admin liên kết với hồ sơ; trang bác sĩ cảnh báo dữ liệu lịch thiếu ngày/giờ có thể ảnh hưởng cách xếp lịch.
- Trợ lý AI chỉ hướng dẫn sử dụng; không truy cập dữ liệu riêng và không lưu hội thoại ở backend theo luồng đã kiểm tra.

## G2. Hướng phát triển gợi ý

| Hạn chế | Hướng phát triển |
|---|---|
| Chưa thấy khôi phục/đổi mật khẩu | Bổ sung quy trình đặt lại mật khẩu có token hết hạn và xác minh email. |
| Chưa thấy hoàn tiền | Thiết kế quy trình hoàn tiền có phân quyền, đối soát với cổng thanh toán, lưu lịch sử và trạng thái xử lý thủ công. |
| Chưa có frontend tests | Thêm component/API tests và E2E tests cho đăng nhập, đặt/hủy lịch, thanh toán và giao diện theo role. |
| Chưa thấy container/CI/deployment artifacts | Bổ sung Docker, pipeline kiểm tra/build và hướng dẫn triển khai; quản lý secrets ngoài mã nguồn. |
| Nhiều tích hợp phụ thuộc cấu hình | Thêm kiểm tra cấu hình lúc khởi động, health/status hiển thị rõ tích hợp nào đang bật mà không lộ giá trị bí mật. |
| AI giới hạn trong hướng dẫn chung | Nếu mở rộng, cần xác định rõ quyền truy cập, dữ liệu được phép dùng, chính sách lưu trữ và cơ chế giám sát; không đưa thông tin y tế riêng vào context khi chưa có kiểm soát phù hợp. |

## Kết thúc

1. **Không xác định:** cấu hình môi trường thật, tài khoản dịch vụ và việc các tích hợp đang hoạt động ở môi trường triển khai; hành vi ngoài mã frontend/backend.
2. **Không đọc:** [application.properties](C:/Users/142857/Documents/GitHub/medibook/backend/src/main/resources/application.properties), `.env`/key/token nếu có, nội dung [setup.ps1](C:/Users/142857/Documents/GitHub/medibook/setup.ps1), [start-demo.ps1](C:/Users/142857/Documents/GitHub/medibook/start-demo.ps1), [start-demo.bat](C:/Users/142857/Documents/GitHub/medibook/start-demo.bat), các script chạy local, dữ liệu trong [data.sql](C:/Users/142857/Documents/GitHub/medibook/database/data.sql), log và artifact build. Không đọc hoặc trích giá trị secret.
3. **Xác nhận:** không sửa, tạo hoặc xóa file; không chạy lệnh, build hay test.
