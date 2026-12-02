# Rule 03: Tiêu Chuẩn Kiến Trúc Frontend ReactJS

Tài liệu này định hình cấu trúc, luồng xử lý và tiêu chuẩn thiết kế giao diện cho Frontend ReactJS.

---

## 1. Mô Hình Kiến Trúc Frontend

```text
Pages (Màn hình chính theo route, gắn Layout)
    ↓
Components (Base Components hoặc Feature Components)
    ↓
Hooks / Global State (Quản lý trạng thái, vòng đời)
    ↓
Services / Axios (Tập trung lời gọi API, gắn Bearer token)
    ↓
REST API Backend
```

---

## 2. Tiêu Chuẩn Thư Viện Giao Diện (Ant Design)

* **Ant Design (antd)** là thư viện UI chính của toàn bộ dự án:
  * Bảng dữ liệu: Dùng `Table` của antd kèm pagination và sorting.
  * Form nhập liệu: Dùng `Form` của antd kèm rules validation hoặc kết hợp validation schema.
  * Thông báo: Dùng `message`, `notification`, `Modal.confirm` của antd.
  * Kanban Board: Xây dựng bằng `Card`, `Col`, `Row` hoặc thư viện kéo thả nhẹ tương thích, không phá vỡ UI antd.
* **Không trộn nhiều UI component library**:
  * Tránh cài thêm Bootstrap, MUI, ChakraUI... gây phình bundle và lệch chuẩn thiết kế.

---

## 3. Phân Chia Thư Mục & Định Tuyến Màn Hình

Tuân thủ cấu trúc thư mục quy định tại [docs/source-tong.md](file:///d:/project-htqlcv/docs/source-tong.md):

```text
src/
├── components/
│   ├── base/           # Các component nguyên tử dùng chung (BaseButton, BaseTable, BaseModal...)
│   ├── common/         # Component dùng chung giao diện (UserAvatar, PageHeader...)
│   └── features/       # Các component chứa nghiệp vụ cụ thể (TaskCard, KanbanColumn, TaskCommentList...)
├── pages/              # Màn hình định tuyến (DashboardPage, ProjectDetailPage, LoginPage, ProfilePage...)
├── layouts/            # Khung sườn UI (MainLayout.tsx, AuthLayout.tsx)
├── routes/             # Cấu hình react-router-dom
├── services/           # Tập hợp các hàm gọi Axios đến backend
├── hooks/              # Custom React Hooks (useSocket, useAuth...)
├── utils/              # Các hàm tiện ích dùng chung (avatar.ts, date.ts...)
└── types/              # Định nghĩa Interface/Type cho DTO & State
```

* **Quy tắc màn hình độc lập**:
  * Trang Hồ sơ cá nhân (`/profile`) và Đặt lại mật khẩu (`/change-password`) là 2 trang độc lập thuộc `src/pages/profile/`, không sử dụng modal/popup lồng nhau.
* **Quy tắc phân quyền hiển thị Task**:
  * Dữ liệu danh sách công việc tự động lọc theo vai trò người dùng (Member chỉ thấy công việc cá nhân được giao; PM thấy tất cả công việc trong các dự án quản lý; Admin thấy toàn bộ công việc hệ thống).
  * Tuyệt đối không dùng switch toggle "Việc của tôi".
* **Quy chuẩn hiển thị tệp Avatar**:
  * Sử dụng helper `getAvatarUrl` (tại `src/utils/avatar.ts`) và component `UserAvatar` để tự động chuyển tiếp đường dẫn tĩnh `/uploads/...` thành URL máy chủ backend.

---

## 4. Xử Lý Trạng Thái Realtime (Socket.IO)

* Khởi tạo kết nối Socket.IO Client tập trung (thông qua Provider hoặc Hook dùng chung).
* Khi nhận event cập nhật từ Socket.IO (ví dụ `task:status-changed`, `notification:new`, `comment:created`, `comment:replied`):
  * Cập nhật trực tiếp vào State của component hoặc Global Store mà **không reload toàn bộ trang**.
  * Hiển thị notification antd nếu sự kiện hướng tới user hiện tại.

---

## 5. Chuẩn Bị Cho Đa Ngôn Ngữ (i18n)

* Tránh viết chuỗi văn bản cứng (hard-coded strings) trực tiếp trong JSX/TSX.
* Sử dụng bộ dịch `t('key')` từ i18n để hỗ trợ song ngữ (Tiếng Việt `vi` và Tiếng Anh `en`).

---

## 6. Tiêu Chuẩn Trải Nghiệm & Thẩm Mỹ Doanh Nghiệp (B2B Modern Enterprise)

Chắt lọc từ tiêu chuẩn thiết kế giao diện chất lượng cao, tối ưu cho ứng dụng quản trị doanh nghiệp:

* **Loại bỏ hoàn toàn phong cách "AI Code / Template AI"**:
  * Cấm chèn icon `prefix` trang trí bên trong các ô nhập liệu chuẩn (Họ tên, Email, Số điện thoại, Mật khẩu).
  * Tiêu đề Card, Modal, Section là text thuần túy, không gắn icon màu mè trang trí.
  * Form Ant Design: Luôn cấu hình `requiredMark={false}` trên `<Form>` để không tự động sinh chữ `(option)` / `(Tùy chọn)`.
  * Dọn sạch nút thừa: Không tạo nút "Làm mới" (refresh) tràn lan, không tạo nút "Khôi phục ban đầu" (reset form), không tạo nút "Quay lại hồ sơ" thừa thãi.
  * Ẩn ID kỹ thuật thô: Không hiển thị `#id`, mã tài khoản, mã task trên giao diện. Cột thời hạn task chỉ hiển thị hạn hoàn thành (`dueDate`).
  * Chuẩn hiển thị danh tính & `<UserAvatar>`: Không render trùng lặp thẻ Text tên cạnh `<UserAvatar>`. Tránh hoàn toàn lỗi chữ rớt dòng từng ký tự theo chiều dọc trên các cột bảng (`vertical text wrapping`).
* **Dữ liệu mẫu chân thực (Realistic Domain Data)**:
  * Tuyệt đối tránh các placeholder sáo rỗng kiểu AI như `"Task 1"`, `"User A"`, `"Title test"`, `"Lorem ipsum"`.
  * Luôn sử dụng dữ liệu bám sát thực tế doanh nghiệp công nghệ: *"Tích hợp cổng thanh toán VNPay"*, *"Thiết kế schema CSDL cho Sprint 1"*, *"Viết unit test cho auth module"*, deadline và tên thành viên thực tế.
* **Tiết chế hiệu ứng chuyển động (Intentional, Subtle Motion)**:
  * Tránh lạm dụng animation hover, zoom, fade-in liên tục trên mọi thẻ/card gây phân tâm khi làm việc.
  * Chỉ áp dụng chuyển động khi phản hồi thao tác người dùng: Skeleton khi đang tải dữ liệu, transition mượt khi kéo thả Kanban, hiển thị drawer/modal mượt mà.
* **Phân cấp thị giác & Mật độ thông tin (Visual Hierarchy & Information Density)**:
  * Sử dụng hệ màu semantic chuẩn của Ant Design Design Tokens:
    * `success` (Xanh lá): `DONE`, đã hoàn thành, duyệt thành công.
    * `processing` (Xanh dương): `IN_PROGRESS`, đang thực hiện.
    * `warning` (Cam vàng): `PENDING`, chờ phê duyệt gia hạn.
    * `error` (Đỏ): `OVERDUE` (quá hạn), `REJECTED` (từ chối), ưu tiên cao nhất (`HIGH`).
    * `default` (Xám): `TODO`, chưa bắt đầu.
  * Thiết kế bảng biểu và thẻ Kanban có mật độ thông tin vừa vặn, dễ scan mắt nhanh, tận dụng `Tag`, `Badge`, `AvatarGroup`, `Tooltip` thay vì nhồi nhét chữ.

---

## 7. Truy Vết Mã Nguồn & Bản Đồ Phụ Thuộc (Code Graph)

* Mọi Page, Component, Axios API Service mới phải được đồng bộ vào [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md).
* Trước khi sửa giao diện hoặc fix lỗi gọi API tại tầng Frontend, Agent bắt buộc phải tra cứu sơ đồ Code Graph để liên kết đúng DTO và Endpoint REST từ Backend.

