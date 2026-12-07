# PHẦN A. CHỨC NĂNG HỆ THỐNG (Chương 1)

## A1. Chức năng theo vai trò

| Vai trò | Chức năng và endpoint/trang liên quan |
|---|---|
| Khách chưa đăng nhập | Xem trang chủ, chuyên khoa, bác sĩ; các trang tương ứng `/`, `/specialties`, `/doctors`; API công khai `GET /api/specialties`, `GET /api/doctors`, `GET /api/appointment-slots`. |
| Khách chưa đăng nhập | Đăng ký/đăng nhập bằng email và mật khẩu: `/register`, `/login`; `POST /api/auth/register`, `POST /api/auth/login`. Đăng nhập Google: `POST /api/auth/google`. |
| Bệnh nhân | Xem hồ sơ, cập nhật hồ sơ: `/profile`; `GET/PUT /api/patients/me`. |
| Bệnh nhân | Tạo lịch từ bác sĩ và khung giờ, xem lịch của mình, hủy lịch hợp lệ: `/booking`, `/my-appointments`; `POST /api/appointments`, `GET /api/appointments/me`, `POST /api/appointments/{appointmentId}/cancel`. |
| Bệnh nhân | Tạo/xem giao dịch SePay: `POST/GET /api/payments/sepay/appointments/{appointmentId}`, `GET /api/payments/sepay/transactions/{paymentId}`. Tạo giao dịch VNPay: `POST /api/payments/vnpay/appointments/{appointmentId}`; trang trả về `/payment/vnpay-return`. |
| Bệnh nhân | Hỏi trợ lý: `POST /api/ai/chat`; giao diện `AiAssistant` được hiển thị trong ứng dụng và kiểm tra vai trò ở frontend. API phía backend yêu cầu đăng nhập. |
| Bác sĩ | Xem lịch, xác nhận lịch đã thanh toán, hoàn thành lịch đã xác nhận: `/doctor`, `/doctor/appointments`; `GET /api/doctor/appointments`, `POST /api/doctor/appointments/{appointmentId}/confirm`, `POST /api/doctor/appointments/{appointmentId}/complete`. |
| Quản trị viên | Dashboard thống kê: `/admin`; `GET /api/admin/dashboard/summary`. Quản lý lịch hẹn, tìm/lọc và xác nhận lịch: `/admin/appointments`; `GET /api/admin/appointments`, `POST /api/admin/appointments/{appointmentId}/confirm`. |
| Quản trị viên | Quản lý chuyên khoa, bác sĩ, khung giờ: `/admin/specialties`, `/admin/doctors`, `/admin/appointment-slots`; CRUD tương ứng tại `/api/specialties`, `/api/doctors`, `/api/appointment-slots`. |
| Quản trị viên | Liên kết tài khoản đăng nhập với hồ sơ bác sĩ: `POST /api/admin/doctors/{doctorId}/account`. |

Backend còn có `GET /api/auth/me` để lấy thông tin tài khoản hiện hành.

## A2. Chức năng nâng cao / điểm nổi bật

- Hỗ trợ đăng nhập Google; backend xác minh chữ ký, issuer, audience, thời hạn và email đã xác minh.
- Có tích hợp VNPay sandbox và SePay; giao dịch dùng đồng VND.
- SePay nhận webhook; kiểm tra API key, tài khoản nhận, loại giao dịch, mã thanh toán, số tiền và thời gian giao dịch. Có lưu dấu sự kiện để xử lý gửi lặp.
- Khung giờ được giữ khi tạo lịch chờ thanh toán. Tác vụ định kỳ chạy mỗi phút, hủy lịch chờ quá 15 phút nếu không có giao dịch còn hiệu lực hoặc cần rà soát, rồi mở lại khung giờ.
- Gửi email qua Spring Mail sau khi transaction commit, gồm các sự kiện thanh toán, hủy, xác nhận, hoàn thành và hết hạn. Gửi mail có thể được bật/tắt bằng cấu hình.
- Trợ lý AI gọi Spring AI `ChatClient` tới Ollama; có giới hạn một yêu cầu đồng thời, giới hạn thời gian chờ và prompt chỉ hướng dẫn sử dụng MediBook.
- Có ba vai trò `ROLE_PATIENT`, `ROLE_DOCTOR`, `ROLE_ADMIN`; backend bảo vệ endpoint theo vai trò.
- Dashboard quản trị tổng hợp lịch hẹn và thanh toán; bộ lọc khoảng ngày bị giới hạn tối đa 366 ngày.
- Quản lý lịch có kiểm tra khung giờ tương lai, giờ kết thúc sau giờ bắt đầu, chồng lấn và khóa đồng thời khi đặt/sửa một số thao tác.

## A3. Quy tắc nghiệp vụ quan trọng

| Quy tắc | Nội dung quan sát được trong mã |
|---|---|
| Tạo lịch | Chỉ tài khoản đang hoạt động có vai trò bệnh nhân mới đặt được. Khung giờ phải `AVAILABLE`, bắt đầu trong tương lai; thao tác khóa bản ghi khung giờ, tạo lịch `PENDING_PAYMENT` và chuyển slot thành `BOOKED`. |
| Thanh toán thành công | Giao dịch thành `SUCCESS`; lịch chuyển từ `PENDING_PAYMENT` sang `PENDING` để chờ tiếp nhận. Nếu giao dịch có cờ cần rà soát, không thể xác nhận tự động. |
| Xác nhận | Bác sĩ chỉ xác nhận lịch thuộc hồ sơ bác sĩ đó; quản trị viên cũng có thể xác nhận. Lịch phải `PENDING`, slot vẫn `BOOKED`, có thanh toán VNPay/SePay thành công và không bị yêu cầu rà soát. |
| Hoàn thành | Bác sĩ chỉ hoàn thành lịch `CONFIRMED`, và phải qua thời điểm kết thúc slot; trạng thái thành `COMPLETED`. |
| Hủy lịch bởi bệnh nhân | Chỉ chủ lịch được hủy; lịch phải `PENDING_PAYMENT` hoặc `PENDING`, slot vẫn `BOOKED`, giờ khám chưa đến. Không cho hủy nếu có giao dịch thành công, giao dịch đang chờ hoặc giao dịch cần rà soát. Không tự xử lý hoàn tiền. |
| Hết hạn | Lịch `PENDING_PAYMENT` quá 15 phút có thể bị tự hủy và slot được mở lại thành `AVAILABLE`; job bỏ qua trường hợp còn thanh toán pending chưa hết hạn, thanh toán thành công hoặc cần rà soát. |
| Tạo/sửa slot | Thời điểm bắt đầu phải trong tương lai; giờ kết thúc sau giờ bắt đầu. Với cùng bác sĩ/ngày, điều kiện chồng lấn là `start < endMới` và `end > startMới`, do đó hai slot liền kề không bị xem là chồng lấn. |
| Sửa/xóa slot | Chỉ cho sửa/xóa nếu slot `AVAILABLE` và chưa có lịch hẹn tham chiếu. Khi sửa slot, bác sĩ được giữ nguyên theo slot hiện tại. |
| Sửa/xóa bác sĩ | Sửa bác sĩ cập nhật thông tin và chuyên khoa; mã không thấy chặn việc sửa khi đã có lịch. Xóa bị chặn nếu bác sĩ có lịch hẹn; nếu chưa có lịch, các slot của bác sĩ bị xóa trước khi xóa bác sĩ. |
| Xóa chuyên khoa | Bị chặn nếu còn bác sĩ thuộc chuyên khoa. Sửa chuyên khoa không thấy điều kiện chặn tương tự. |
