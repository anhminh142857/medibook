-- Dữ liệu mẫu độc lập để demo Medibook trên MySQL 8.0 (InnoDB, utf8mb4).
-- Chạy thủ công từ thư mục gốc repo: mysql --default-character-set=utf8mb4 -u <user> -p medibook_demo < database/data.sql
-- Chỉ chạy trên database medibook_demo còn trống, các bảng đã được Hibernate tạo sẵn.
-- CẢNH BÁO: Không chạy trên database có dữ liệu thật; script không xóa dữ liệu cũ.
SET NAMES utf8mb4;

INSERT INTO roles (id, name) VALUES
(1, 'ROLE_ADMIN'),
(2, 'ROLE_DOCTOR'),
(3, 'ROLE_PATIENT');

INSERT INTO users
(id, full_name, email, phone, date_of_birth, gender, address, password_hash, provider, provider_id, status, created_at)
VALUES
(1, 'Quản trị viên Demo', 'quantri@example.com', '0900000001', '1985-01-10', 'OTHER', 'Hà Nội', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:00:00'),
(2, 'BS. Nguyễn Minh An', 'minhan.bs@example.com', '0901000001', '1978-03-12', 'MALE', 'Hà Nội', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:01:00'),
(3, 'BS. Trần Thu Bình', 'thubinh.bs@example.com', '0901000002', '1982-07-24', 'FEMALE', 'Đà Nẵng', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:02:00'),
(4, 'BS. Lê Quốc Cường', 'quoccuong.bs@example.com', '0901000003', '1975-11-05', 'MALE', 'TP. Hồ Chí Minh', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:03:00'),
(5, 'BS. Phạm Ngọc Dung', 'ngocdung.bs@example.com', '0901000004', '1986-02-18', 'FEMALE', 'Cần Thơ', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:04:00'),
(6, 'BS. Hoàng Gia Huy', 'giahuy.bs@example.com', '0901000005', '1980-09-09', 'MALE', 'Huế', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:05:00'),
(7, 'BS. Vũ Thanh Hà', 'thanhha.bs@example.com', '0901000006', '1988-04-30', 'FEMALE', 'Hà Nội', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:06:00'),
(8, 'BS. Đặng Đức Khang', 'duckhang.bs@example.com', '0901000007', '1979-06-14', 'MALE', 'Đà Nẵng', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:07:00'),
(9, 'BS. Bùi Thảo Linh', 'thaolinh.bs@example.com', '0901000008', '1984-12-02', 'FEMALE', 'TP. Hồ Chí Minh', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:08:00'),
(10, 'BS. Đỗ Anh Minh', 'anhminh.bs@example.com', '0901000009', '1977-08-21', 'MALE', 'Cần Thơ', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:09:00'),
(11, 'BS. Hồ Kim Ngân', 'kimngan.bs@example.com', '0901000010', '1987-05-16', 'FEMALE', 'Huế', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:10:00'),
(12, 'BS. Ngô Tuấn Phong', 'tuanphong.bs@example.com', '0901000011', '1981-10-03', 'MALE', 'Hà Nội', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:11:00'),
(13, 'BS. Dương Mỹ Quyên', 'myquyen.bs@example.com', '0901000012', '1983-01-27', 'FEMALE', 'Đà Nẵng', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:12:00'),
(14, 'BS. Lý Thành Sơn', 'thanhson.bs@example.com', '0901000013', '1976-04-08', 'MALE', 'TP. Hồ Chí Minh', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:13:00'),
(15, 'BS. Mai Hoài Thương', 'hoaithuong.bs@example.com', '0901000014', '1989-11-19', 'FEMALE', 'Cần Thơ', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:14:00'),
(16, 'BS. Phan Việt Long', 'vietlong.bs@example.com', '0901000015', '1974-02-25', 'MALE', 'Huế', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:15:00'),
(17, 'BS. Cao Bảo Trâm', 'baotram.bs@example.com', '0901000016', '1985-06-11', 'FEMALE', 'Hà Nội', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:16:00'),
(18, 'BS. Trương Hải Nam', 'hainam.bs@example.com', '0901000017', '1982-09-17', 'MALE', 'Đà Nẵng', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:17:00'),
(19, 'BS. Đinh Phương Uyên', 'phuonguyen.bs@example.com', '0901000018', '1988-03-06', 'FEMALE', 'TP. Hồ Chí Minh', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:18:00'),
(20, 'BS. Nguyễn Khánh Vân', 'khanhvan.bs@example.com', '0901000019', '1979-12-28', 'FEMALE', 'Cần Thơ', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:19:00'),
(21, 'BS. Trần Đức Việt', 'ducviet.bs@example.com', '0901000020', '1986-07-13', 'MALE', 'Huế', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-20 08:20:00'),
(22, 'Nguyễn Hoàng Nam', 'hoangnam.patient@example.com', '0912000001', '1993-01-15', 'MALE', 'Hà Nội', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:00:00'),
(23, 'Trần Ngọc Lan', 'ngoclan.patient@example.com', '0912000002', '1988-08-22', 'FEMALE', 'Đà Nẵng', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:01:00'),
(24, 'Lê Minh Huy', 'minhhuy.patient@example.com', '0912000003', '2001-04-09', 'MALE', 'TP. Hồ Chí Minh', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:02:00'),
(25, 'Phạm Thùy Dương', 'thuyduong.patient@example.com', '0912000004', '1996-11-30', 'FEMALE', 'Cần Thơ', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:03:00'),
(26, 'Võ Gia Bảo', 'giabao.patient@example.com', '0912000005', '2010-06-18', 'MALE', 'Huế', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:04:00'),
(27, 'Đặng Mỹ Linh', 'mylinh.patient@example.com', '0912000006', '1990-02-03', 'FEMALE', 'Hà Nội', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:05:00'),
(28, 'Bùi Quốc Khánh', 'quockhanh.patient@example.com', '0912000007', '1984-09-27', 'MALE', 'Đà Nẵng', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:06:00'),
(29, 'Đỗ Thanh Tâm', 'thanhtam.patient@example.com', '0912000008', '1998-12-12', 'FEMALE', 'TP. Hồ Chí Minh', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:07:00'),
(30, 'Hồ Anh Tuấn', 'anhtuan.patient@example.com', '0912000009', '1972-05-06', 'MALE', 'Cần Thơ', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:08:00'),
(31, 'Ngô Khánh Chi', 'khanhchi.patient@example.com', '0912000010', '2004-03-21', 'FEMALE', 'Huế', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:09:00'),
(32, 'Dương Đức Thịnh', 'ducthinh.patient@example.com', '0912000011', '1987-07-19', 'MALE', 'Hà Nội', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:10:00'),
(33, 'Lý Bảo Ngọc', 'baongoc.patient@example.com', '0912000012', '1992-10-01', 'FEMALE', 'Đà Nẵng', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:11:00'),
(34, 'Mai Nhật Minh', 'nhatminh.patient@example.com', '0912000013', '2008-01-25', 'MALE', 'TP. Hồ Chí Minh', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:12:00'),
(35, 'Phan Thu Hà', 'thuha.patient@example.com', '0912000014', '1970-04-14', 'FEMALE', 'Cần Thơ', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:13:00'),
(36, 'Cao Tiến Đạt', 'tiendat.patient@example.com', '0912000015', '1999-09-08', 'MALE', 'Huế', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:14:00'),
(37, 'Trương Hải Yến', 'haiyen.patient@example.com', '0912000016', '1981-06-23', 'FEMALE', 'Hà Nội', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:15:00'),
(38, 'Đinh Văn Phúc', 'vanphuc.patient@example.com', '0912000017', '1995-02-17', 'MALE', 'Đà Nẵng', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:16:00'),
(39, 'Nguyễn Thị Quỳnh', 'thiquynh.patient@example.com', '0912000018', '2002-12-05', 'FEMALE', 'TP. Hồ Chí Minh', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:17:00'),
(40, 'Vũ Thành Công', 'thanhcong.patient@example.com', '0912000019', '1968-08-31', 'MALE', 'Cần Thơ', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:18:00'),
(41, 'Hoàng Diệu My', 'dieumy.patient@example.com', '0912000020', '1997-05-29', 'FEMALE', 'Huế', '$2a$10$6QxWqWd2uKaZEkT2V2Z8vO9gfKd/SHmXQRxaJUfZMjA56fcV9OLl2', 'LOCAL', NULL, 'ACTIVE', '2026-11-21 09:19:00');

INSERT INTO user_roles (user_id, role_id) VALUES
(1, 1),
(2, 2), (3, 2), (4, 2), (5, 2), (6, 2), (7, 2), (8, 2), (9, 2), (10, 2), (11, 2),
(12, 2), (13, 2), (14, 2), (15, 2), (16, 2), (17, 2), (18, 2), (19, 2), (20, 2), (21, 2),
(22, 3), (23, 3), (24, 3), (25, 3), (26, 3), (27, 3), (28, 3), (29, 3), (30, 3),
(31, 3), (32, 3), (33, 3), (34, 3), (35, 3), (36, 3), (37, 3), (38, 3), (39, 3), (40, 3), (41, 3);

INSERT INTO specialties (id, name, description) VALUES
(1, 'Nội tổng quát', 'Khám sức khỏe tổng quát và tư vấn các vấn đề nội khoa thường gặp.'),
(2, 'Nhi khoa', 'Khám và tư vấn chăm sóc sức khỏe, dinh dưỡng cho trẻ em.'),
(3, 'Tim mạch', 'Khám, tư vấn và theo dõi sức khỏe tim mạch.'),
(4, 'Da liễu', 'Khám và tư vấn các vấn đề về da, tóc và móng.'),
(5, 'Tai mũi họng', 'Khám và tư vấn các bệnh lý tai, mũi và họng.'),
(6, 'Răng hàm mặt', 'Khám và tư vấn chăm sóc răng miệng, hàm và mặt.'),
(7, 'Mắt', 'Khám và tư vấn sức khỏe thị lực và các bệnh lý về mắt.'),
(8, 'Thần kinh', 'Khám và tư vấn các vấn đề về hệ thần kinh.'),
(9, 'Sản phụ khoa', 'Tư vấn chăm sóc sức khỏe sinh sản và phụ khoa.'),
(10, 'Cơ xương khớp', 'Khám và tư vấn các vấn đề về cơ, xương và khớp.');

INSERT INTO doctors (id, full_name, phone, bio, specialty_id, user_id) VALUES
(1, 'BS. Nguyễn Minh An', '0901000001', 'Bác sĩ tư vấn chăm sóc sức khỏe nội khoa tổng quát.', 1, 2),
(2, 'BS. Trần Thu Bình', '0901000002', 'Bác sĩ tư vấn chăm sóc và dinh dưỡng nhi khoa.', 2, 3),
(3, 'BS. Lê Quốc Cường', '0901000003', 'Bác sĩ tư vấn theo dõi sức khỏe tim mạch.', 3, 4),
(4, 'BS. Phạm Ngọc Dung', '0901000004', 'Bác sĩ tư vấn chăm sóc da và các vấn đề da liễu.', 4, 5),
(5, 'BS. Hoàng Gia Huy', '0901000005', 'Bác sĩ tư vấn các bệnh lý tai mũi họng.', 5, 6),
(6, 'BS. Vũ Thanh Hà', '0901000006', 'Bác sĩ tư vấn chăm sóc sức khỏe răng miệng.', 6, 7),
(7, 'BS. Đặng Đức Khang', '0901000007', 'Bác sĩ tư vấn thị lực và sức khỏe mắt.', 7, 8),
(8, 'BS. Bùi Thảo Linh', '0901000008', 'Bác sĩ tư vấn các vấn đề về hệ thần kinh.', 8, 9),
(9, 'BS. Đỗ Anh Minh', '0901000009', 'Bác sĩ tư vấn sức khỏe sinh sản và phụ khoa.', 9, 10),
(10, 'BS. Hồ Kim Ngân', '0901000010', 'Bác sĩ tư vấn chăm sóc cơ xương khớp.', 10, 11),
(11, 'BS. Ngô Tuấn Phong', '0901000011', 'Bác sĩ tư vấn chăm sóc sức khỏe nội khoa tổng quát.', 1, 12),
(12, 'BS. Dương Mỹ Quyên', '0901000012', 'Bác sĩ tư vấn chăm sóc và dinh dưỡng nhi khoa.', 2, 13),
(13, 'BS. Lý Thành Sơn', '0901000013', 'Bác sĩ tư vấn theo dõi sức khỏe tim mạch.', 3, 14),
(14, 'BS. Mai Hoài Thương', '0901000014', 'Bác sĩ tư vấn chăm sóc da và các vấn đề da liễu.', 4, 15),
(15, 'BS. Phan Việt Long', '0901000015', 'Bác sĩ tư vấn các bệnh lý tai mũi họng.', 5, 16),
(16, 'BS. Cao Bảo Trâm', '0901000016', 'Bác sĩ tư vấn chăm sóc sức khỏe răng miệng.', 6, 17),
(17, 'BS. Trương Hải Nam', '0901000017', 'Bác sĩ tư vấn thị lực và sức khỏe mắt.', 7, 18),
(18, 'BS. Đinh Phương Uyên', '0901000018', 'Bác sĩ tư vấn các vấn đề về hệ thần kinh.', 8, 19),
(19, 'BS. Nguyễn Khánh Vân', '0901000019', 'Bác sĩ tư vấn sức khỏe sinh sản và phụ khoa.', 9, 20),
(20, 'BS. Trần Đức Việt', '0901000020', 'Bác sĩ tư vấn chăm sóc cơ xương khớp.', 10, 21);

INSERT INTO appointment_slots (id, doctor_id, slot_date, start_time, end_time, status) VALUES
(1,1,'2026-11-27','08:00:00','09:00:00','BOOKED'), (2,1,'2026-11-27','13:00:00','14:00:00','BOOKED'), (3,1,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (4,1,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (5,1,'2026-12-02','10:00:00','11:00:00','BOOKED'), (6,1,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (7,1,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (8,1,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (9,1,'2026-12-04','09:00:00','10:00:00','BOOKED'), (10,1,'2026-12-04','14:00:00','15:00:00','BOOKED'),
(11,2,'2026-11-27','08:00:00','09:00:00','BOOKED'), (12,2,'2026-11-27','13:00:00','14:00:00','BOOKED'), (13,2,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (14,2,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (15,2,'2026-12-02','10:00:00','11:00:00','BOOKED'), (16,2,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (17,2,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (18,2,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (19,2,'2026-12-04','09:00:00','10:00:00','BOOKED'), (20,2,'2026-12-04','14:00:00','15:00:00','BOOKED'),
(21,3,'2026-11-27','08:00:00','09:00:00','BOOKED'), (22,3,'2026-11-27','13:00:00','14:00:00','BOOKED'), (23,3,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (24,3,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (25,3,'2026-12-02','10:00:00','11:00:00','BOOKED'), (26,3,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (27,3,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (28,3,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (29,3,'2026-12-04','09:00:00','10:00:00','BOOKED'), (30,3,'2026-12-04','14:00:00','15:00:00','BOOKED'),
(31,4,'2026-11-27','08:00:00','09:00:00','BOOKED'), (32,4,'2026-11-27','13:00:00','14:00:00','BOOKED'), (33,4,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (34,4,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (35,4,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (36,4,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (37,4,'2026-12-03','08:00:00','09:00:00','BOOKED'), (38,4,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (39,4,'2026-12-04','09:00:00','10:00:00','BOOKED'), (40,4,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(41,5,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (42,5,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (43,5,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (44,5,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (45,5,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (46,5,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (47,5,'2026-12-03','08:00:00','09:00:00','BOOKED'), (48,5,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (49,5,'2026-12-04','09:00:00','10:00:00','BOOKED'), (50,5,'2026-12-04','14:00:00','15:00:00','BOOKED'),
(51,6,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (52,6,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (53,6,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (54,6,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (55,6,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (56,6,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (57,6,'2026-12-03','08:00:00','09:00:00','BOOKED'), (58,6,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (59,6,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (60,6,'2026-12-04','14:00:00','15:00:00','BOOKED'),
(61,7,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (62,7,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (63,7,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (64,7,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (65,7,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (66,7,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (67,7,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (68,7,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (69,7,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (70,7,'2026-12-04','14:00:00','15:00:00','BOOKED'),
(71,8,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (72,8,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (73,8,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (74,8,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (75,8,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (76,8,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (77,8,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (78,8,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (79,8,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (80,8,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(81,9,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (82,9,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (83,9,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (84,9,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (85,9,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (86,9,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (87,9,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (88,9,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (89,9,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (90,9,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(91,10,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (92,10,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (93,10,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (94,10,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (95,10,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (96,10,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (97,10,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (98,10,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (99,10,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (100,10,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(101,11,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (102,11,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (103,11,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (104,11,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (105,11,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (106,11,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (107,11,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (108,11,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (109,11,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (110,11,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(111,12,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (112,12,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (113,12,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (114,12,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (115,12,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (116,12,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (117,12,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (118,12,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (119,12,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (120,12,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(121,13,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (122,13,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (123,13,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (124,13,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (125,13,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (126,13,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (127,13,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (128,13,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (129,13,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (130,13,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(131,14,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (132,14,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (133,14,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (134,14,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (135,14,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (136,14,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (137,14,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (138,14,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (139,14,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (140,14,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(141,15,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (142,15,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (143,15,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (144,15,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (145,15,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (146,15,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (147,15,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (148,15,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (149,15,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (150,15,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(151,16,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (152,16,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (153,16,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (154,16,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (155,16,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (156,16,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (157,16,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (158,16,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (159,16,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (160,16,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(161,17,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (162,17,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (163,17,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (164,17,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (165,17,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (166,17,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (167,17,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (168,17,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (169,17,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (170,17,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(171,18,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (172,18,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (173,18,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (174,18,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (175,18,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (176,18,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (177,18,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (178,18,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (179,18,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (180,18,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(181,19,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (182,19,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (183,19,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (184,19,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (185,19,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (186,19,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (187,19,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (188,19,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (189,19,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (190,19,'2026-12-04','14:00:00','15:00:00','AVAILABLE'),
(191,20,'2026-11-27','08:00:00','09:00:00','AVAILABLE'), (192,20,'2026-11-27','13:00:00','14:00:00','AVAILABLE'), (193,20,'2026-11-30','09:00:00','10:00:00','AVAILABLE'), (194,20,'2026-11-30','14:00:00','15:00:00','AVAILABLE'), (195,20,'2026-12-02','10:00:00','11:00:00','AVAILABLE'), (196,20,'2026-12-02','15:00:00','16:00:00','AVAILABLE'), (197,20,'2026-12-03','08:00:00','09:00:00','AVAILABLE'), (198,20,'2026-12-03','13:00:00','14:00:00','AVAILABLE'), (199,20,'2026-12-04','09:00:00','10:00:00','AVAILABLE'), (200,20,'2026-12-04','14:00:00','15:00:00','AVAILABLE');

INSERT INTO appointment_slots (doctor_id, slot_date, start_time, end_time, status)
WITH RECURSIVE slot_dates (slot_date) AS (
    SELECT CAST('2026-12-02' AS DATE)
    UNION ALL
    SELECT slot_date + INTERVAL 1 DAY
    FROM slot_dates
    WHERE slot_date < CAST('2026-12-31' AS DATE)
),
slot_times (start_time, end_time) AS (
    SELECT CAST('08:00:00' AS TIME), CAST('09:00:00' AS TIME)
    UNION ALL SELECT CAST('09:00:00' AS TIME), CAST('10:00:00' AS TIME)
    UNION ALL SELECT CAST('10:00:00' AS TIME), CAST('11:00:00' AS TIME)
    UNION ALL SELECT CAST('13:00:00' AS TIME), CAST('14:00:00' AS TIME)
    UNION ALL SELECT CAST('14:00:00' AS TIME), CAST('15:00:00' AS TIME)
    UNION ALL SELECT CAST('15:00:00' AS TIME), CAST('16:00:00' AS TIME)
)
SELECT d.id, days.slot_date, times.start_time, times.end_time, 'AVAILABLE'
FROM doctors AS d
CROSS JOIN slot_dates AS days
CROSS JOIN slot_times AS times
WHERE NOT EXISTS (
    SELECT 1
    FROM appointment_slots AS existing_slot
    WHERE existing_slot.doctor_id = d.id
      AND existing_slot.slot_date = days.slot_date
      AND existing_slot.start_time = times.start_time
);

INSERT INTO appointments (id, patient_id, doctor_id, slot_id, status, created_at) VALUES
(1,22,1,1,'PENDING','2026-11-26 07:00:00'),
(2,23,2,11,'PENDING','2026-11-26 07:10:00'),
(3,24,3,21,'PENDING','2026-11-26 07:20:00'),
(4,25,4,31,'PENDING','2026-11-26 07:30:00'),
(5,26,1,2,'COMPLETED','2026-11-26 08:00:00'),
(6,27,2,12,'COMPLETED','2026-11-26 08:10:00'),
(7,28,3,22,'COMPLETED','2026-11-26 08:20:00'),
(8,29,4,32,'COMPLETED','2026-11-26 08:30:00'),
(9,30,1,3,'CANCELLED','2026-11-29 09:00:00'),
(10,31,2,13,'CANCELLED','2026-11-29 09:10:00'),
(11,32,3,23,'CANCELLED','2026-11-29 09:20:00'),
(12,33,1,5,'CONFIRMED','2026-12-01 10:00:00'),
(13,34,2,15,'CONFIRMED','2026-12-01 10:10:00'),
(14,35,3,25,'CONFIRMED','2026-12-01 10:20:00'),
(15,36,4,37,'CONFIRMED','2026-12-02 02:00:00'),
(16,37,5,47,'CONFIRMED','2026-12-02 02:05:00'),
(17,38,6,57,'CONFIRMED','2026-12-02 02:10:00'),
(18,39,1,9,'PENDING_PAYMENT','2026-12-02 02:20:00'),
(19,40,2,19,'PENDING_PAYMENT','2026-12-02 02:25:00'),
(20,41,3,29,'PENDING_PAYMENT','2026-12-02 02:30:00'),
(21,22,4,39,'PENDING_PAYMENT','2026-12-02 02:35:00'),
(22,23,5,49,'PENDING_PAYMENT','2026-12-02 02:40:00'),
(23,24,1,10,'PENDING','2026-12-02 03:00:00'),
(24,25,2,20,'PENDING','2026-12-02 03:05:00'),
(25,26,3,30,'PENDING','2026-12-02 03:10:00'),
(26,27,4,40,'PENDING','2026-12-02 03:15:00'),
(27,28,5,50,'PENDING','2026-12-02 03:20:00'),
(28,29,6,60,'PENDING','2026-12-02 03:25:00'),
(29,30,7,70,'PENDING','2026-12-02 03:30:00');

INSERT INTO payment_transactions
(id, appointment_id, txn_ref, amount, currency, provider, status, gateway_transaction_no, bank_code, response_code, gateway_transaction_status, payment_url, expires_at, paid_at, requires_review, review_reason, created_at, updated_at)
VALUES
(1,5,'DEMO00000001',100000,'VND','VNPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-11-27 08:00:00','2026-11-26 10:00:00',1,'Giao dịch mẫu cần rà soát thủ công.','2026-11-26 08:00:00','2026-11-26 10:00:00'),
(2,6,'DEMO00000002',100000,'VND','SEPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-11-27 08:00:00','2026-11-26 10:10:00',0,NULL,'2026-11-26 08:10:00','2026-11-26 10:10:00'),
(3,7,'DEMO00000003',100000,'VND','VNPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-11-27 08:00:00','2026-11-26 10:20:00',0,NULL,'2026-11-26 08:20:00','2026-11-26 10:20:00'),
(4,8,'DEMO00000004',100000,'VND','SEPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-11-27 08:00:00','2026-11-26 10:30:00',0,NULL,'2026-11-26 08:30:00','2026-11-26 10:30:00'),
(5,9,'DEMO00000005',100000,'VND','VNPAY','FAILED',NULL,NULL,'99','99',NULL,'2026-11-30 08:00:00',NULL,0,NULL,'2026-11-29 09:00:00','2026-11-29 09:30:00'),
(6,10,'DEMO00000006',100000,'VND','SEPAY','FAILED',NULL,NULL,'99','99',NULL,'2026-11-30 08:00:00',NULL,0,NULL,'2026-11-29 09:10:00','2026-11-29 09:40:00'),
(7,11,'DEMO00000007',100000,'VND','VNPAY','FAILED',NULL,NULL,'99','99',NULL,'2026-11-30 08:00:00',NULL,0,NULL,'2026-11-29 09:20:00','2026-11-29 09:50:00'),
(8,12,'DEMO00000008',100000,'VND','SEPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-02 09:00:00','2026-12-01 11:00:00',0,NULL,'2026-12-01 10:00:00','2026-12-01 11:00:00'),
(9,13,'DEMO00000009',100000,'VND','VNPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-02 09:00:00','2026-12-01 11:10:00',0,NULL,'2026-12-01 10:10:00','2026-12-01 11:10:00'),
(10,14,'DEMO00000010',100000,'VND','SEPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-02 09:00:00','2026-12-01 11:20:00',0,NULL,'2026-12-01 10:20:00','2026-12-01 11:20:00'),
(11,15,'DEMO00000011',100000,'VND','VNPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-03 07:00:00','2026-12-02 01:00:00',0,NULL,'2026-12-02 00:55:00','2026-12-02 01:00:00'),
(12,16,'DEMO00000012',100000,'VND','SEPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-03 07:00:00','2026-12-02 01:10:00',0,NULL,'2026-12-02 01:05:00','2026-12-02 01:10:00'),
(13,17,'DEMO00000013',100000,'VND','VNPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-03 07:00:00','2026-12-02 01:20:00',0,NULL,'2026-12-02 01:15:00','2026-12-02 01:20:00'),
(14,18,'DEMO00000014',100000,'VND','SEPAY','PENDING',NULL,NULL,NULL,NULL,NULL,'2026-12-03 23:59:59',NULL,0,NULL,'2026-12-02 02:20:00','2026-12-02 02:20:00'),
(15,19,'DEMO00000015',100000,'VND','VNPAY','PENDING',NULL,NULL,NULL,NULL,NULL,'2026-12-03 23:59:59',NULL,0,NULL,'2026-12-02 02:25:00','2026-12-02 02:25:00'),
(16,20,'DEMO00000016',100000,'VND','SEPAY','PENDING',NULL,NULL,NULL,NULL,NULL,'2026-12-03 23:59:59',NULL,0,NULL,'2026-12-02 02:30:00','2026-12-02 02:30:00'),
(17,21,'DEMO00000017',100000,'VND','VNPAY','PENDING',NULL,NULL,NULL,NULL,NULL,'2026-12-03 23:59:59',NULL,0,NULL,'2026-12-02 02:35:00','2026-12-02 02:35:00'),
(18,22,'DEMO00000018',100000,'VND','SEPAY','PENDING',NULL,NULL,NULL,NULL,NULL,'2026-12-03 23:59:59',NULL,0,NULL,'2026-12-02 02:40:00','2026-12-02 02:40:00'),
(19,23,'DEMO00000019',100000,'VND','VNPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-04 07:00:00','2026-12-02 03:00:00',0,NULL,'2026-12-02 02:55:00','2026-12-02 03:00:00'),
(20,24,'DEMO00000020',100000,'VND','SEPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-04 07:00:00','2026-12-02 03:05:00',0,NULL,'2026-12-02 03:00:00','2026-12-02 03:05:00'),
(21,25,'DEMO00000021',100000,'VND','VNPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-04 07:00:00','2026-12-02 03:10:00',0,NULL,'2026-12-02 03:05:00','2026-12-02 03:10:00'),
(22,26,'DEMO00000022',100000,'VND','SEPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-04 07:00:00','2026-12-02 03:15:00',0,NULL,'2026-12-02 03:10:00','2026-12-02 03:15:00'),
(23,27,'DEMO00000023',100000,'VND','VNPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-04 07:00:00','2026-12-02 03:20:00',0,NULL,'2026-12-02 03:15:00','2026-12-02 03:20:00'),
(24,28,'DEMO00000024',100000,'VND','SEPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-04 07:00:00','2026-12-02 03:25:00',0,NULL,'2026-12-02 03:20:00','2026-12-02 03:25:00'),
(25,29,'DEMO00000025',100000,'VND','VNPAY','SUCCESS',NULL,NULL,'00','00',NULL,'2026-12-04 07:00:00','2026-12-02 03:30:00',0,NULL,'2026-12-02 03:25:00','2026-12-02 03:30:00');

ALTER TABLE roles AUTO_INCREMENT = 4;
ALTER TABLE users AUTO_INCREMENT = 42;
ALTER TABLE specialties AUTO_INCREMENT = 11;
ALTER TABLE doctors AUTO_INCREMENT = 21;
ALTER TABLE appointment_slots AUTO_INCREMENT = 3681;
ALTER TABLE appointments AUTO_INCREMENT = 30;
ALTER TABLE payment_transactions AUTO_INCREMENT = 26;
