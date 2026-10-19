# THIẾT KẾ GIAO DIỆN & LUỒNG NGƯỜI DÙNG (WIREFRAME & UI/UX SPECIFICATIONS)

## Đề tài: Xây dựng hệ thống quản lý công việc và dự án cho doanh nghiệp
* **Framework**: ReactJS 19 + TypeScript
* **UI Component Library**: Ant Design (antd) v5
* **Phong cách thiết kế**: Hiện đại, thanh lịch, chuẩn mực Enterprise Dashboard, độ tương phản sắc nét, có micro-animations nhẹ nhàng.

---

## 1. HỆ THỐNG ĐIỀU HƯỚNG & CẤU TRÚC LAYOUT (LAYOUT ARCHITECTURE)

Hệ thống được chia thành 2 Layout chính:

### 1.1 `AuthLayout` (Dành cho trang chưa đăng nhập)
* **URL**: `/login`, `/forgot-password`, `/reset-password`
* **Cấu trúc**:
  - Giao diện chia đôi màn hình (Split screen):
    - Cột trái: Hero banner nhận diện thương hiệu công ty, slogan đồ án tốt nghiệp, illustration trực quan.
    - Cột phải: Card Ant Design chứa form đăng nhập / khôi phục mật khẩu, nút đổi ngôn ngữ (VI / EN).
  - Tích hợp Zod form validation phản hồi tức thời.

### 1.2 `MainLayout` (Dành cho người dùng đã đăng nhập)
* **Cấu trúc khung giao diện**:
  - **Sidebar (Menu trái)**:
    - Logo thương hiệu + Nút thu nhỏ/mở rộng (Collapse/Expand).
    - Menu động phân quyền theo vai trò (`Admin`, `PM`, `Member`):
      - 📊 Dashboard (`/dashboard`)
      - 📁 Quản lý dự án (`/projects`)
      - 👥 Quản lý người dùng (`/users` - Chỉ hiển thị cho Admin)
      - 📝 Báo cáo tổng hợp (`/reports` - Cho Admin / PM)
      - 📜 Nhật ký hoạt động (`/activity-logs` - Cho Admin / PM)
  - **Header (Thanh trên)**:
    - Breadcrumb dẫn hướng trang hiện tại.
    - Công tắc chuyển đổi ngôn ngữ (Tiếng Việt 🇻🇳 / English 🇬🇧).
    - Chuông thông báo (Bell Icon) tích hợp Antd `Badge` đếm số lượng chưa đọc + `Popover` danh sách thông báo realtime.
    - Avatar người dùng + Dropdown menu: "Hồ sơ cá nhân", "Đổi mật khẩu", "Đăng xuất".
  - **Content (Khu vực nội dung chính)**:
    - Chứa nội dung từng trang với padding tiêu chuẩn, nền xám nhạt (`#f5f5f5` hoặc dark mode), các Card nội dung màu trắng bo tròn viền nhẹ.

---

## 2. PHÁC THẢO CÁC MÀN HÌNH CHÍNH (KEY SCREEN WIREFRAMES)

### 2.1 Bảng Điều Khiển (Dashboard)

```text
+-----------------------------------------------------------------------------------+
|  [Sidebar]  |  Header: Breadcrumb > Dashboard      [🌐 VI] [🔔 3] [Avatar: PM Nam v] |
|-------------+---------------------------------------------------------------------|
| [Dashboard] |  THỐNG KÊ NHANH:                                                   |
| [Projects]  |  +----------------+  +----------------+  +---------------+          |
| [Users]     |  | 📁 Tổng Dự Án  |  | ⏳ Việc Đang Làm |  | ⚠️ Sắp Đến Hạn |          |
| [Reports]   |  |       12       |  |       28       |  |       4       |          |
| [Logs]      |  +----------------+  +----------------+  +---------------+          |
|             |                                                                     |
|             |  TIẾN ĐỘ DỰ ÁN CỦA BẠN:                 YÊU CẦU GIA HẠN CHỜ DUYỆT:  |
|             |  +-----------------------------------+  +------------------------+  |
|             |  | Project ERP     [=======>   ] 65% |  | Task #104: Login UI    |  |
|             |  | Mobile App      [=========> ] 80% |  | Member: Trần Văn B     |  |
|             |  | Landing Page    [===>       ] 30% |  | Hạn mới: 10/10/2026    |  |
|             |  +-----------------------------------+  | [ Duyệt ]  [ Từ chối ] |  |
|             |                                         +------------------------+  |
+-----------------------------------------------------------------------------------+
```

---

### 2.2 Quản Lý Dự Án & Bảng Kanban (Kanban Board)

* **URL**: `/projects/:id` (Với các Tab: *Bảng Kanban*, *Danh sách Task*, *Thành viên*, *Tài liệu*, *Lộ trình & Cột mốc*, *Lịch sử*)

```text
+-----------------------------------------------------------------------------------+
|  Dự án: ERP DOANH NGHIỆP  [Mã: PRJ-001]  [+ Thêm Task]  [Phân công thành viên]     |
|  Tabs: [ BẢNG KANBAN ]  [ Danh Sách ]  [ Thành Viên ]  [ Tài Liệu ]  [ Roadmap ]  |
|-----------------------------------------------------------------------------------|
|  CỘT 1: CẦN LÀM (TODO)     |  CỘT 2: ĐANG LÀM (IN_PROGRESS) |  CỘT 3: HOÀN THÀNH (DONE) |
|  [ Đếm: 3 thẻ ]            |  [ Đếm: 2 thẻ ]                |  [ Đếm: 5 thẻ ]           |
|----------------------------+--------------------------------+---------------------------|
|  +-----------------------+ |  +---------------------------+ |  +----------------------+ |
|  | #101: Thiết kế DB     | |  | #102: Viết Auth API       | |  | #99: Tạo khung code  | |
|  | Ưu tiên: [CAO]        | |  | Ưu tiên: [KHẨN CẤP]       | |  | Ưu tiên: [TRUNG BÌNH]| |
|  | Assignee: Nam Đỗ      | |  | Assignee: Hoàng Long      | |  | Assignee: Hoàng Long | |
|  | Hạn: 08/10/2026       | |  | Hạn: 06/10/2026           | |  | Hoàn thành: 04/10    | |
|  | [💬 2 bình luận]      | |  | [💬 5 bình luận]          | |  | [💬 1 bình luận]     | |
|  +-----------------------+ |  +---------------------------+ |  +----------------------+ |
|  +-----------------------+ |                                |                           |
|  | #103: Wireframe UI    | |                                |                           |
|  | Ưu tiên: [TRUNG BÌNH] | |                                |                           |
|  | Assignee: Mai Anh     | |                                |                           |
|  | Hạn: 09/10/2026       | |                                |                           |
|  +-----------------------+ |                                |                           |
+-----------------------------------------------------------------------------------+
```

---

### 2.3 Modal Chi Tiết Task, Bình Luận & Xin Gia Hạn Deadline

Khi người dùng click vào một thẻ Task trên Kanban:
- **Cột trái Modal**:
  - Tiêu đề task (có thể inline edit nếu là PM).
  - Mô tả chi tiết (Markdown/Text).
  - Khối trao đổi bình luận (Comment Box): Danh sách các comment kèm Avatar, thời gian (`2 giờ trước`), và ô nhập comment nhanh.
- **Cột phải Modal (Thuộc tính task)**:
  - Trạng thái: Dropdown `TODO`, `IN_PROGRESS`, `DONE`.
  - Người thực hiện: Avatar + Tên người được gán.
  - Hạn chót (Deadline): Hiển thị ngày.
  - **Nút "Xin gia hạn deadline"** (Dành cho Member khi gần đến hạn):
    - Mở pop-up nhỏ: Chọn ngày đề xuất mới + Lý do xin gia hạn.
    - Nhấn "Gửi đề xuất" $\rightarrow$ Bắn thông báo realtime Socket.IO đến PM.

---

### 2.4 Popover Chuông Thông Báo Realtime (Notification Dropdown)

```text
+----------------------------------------------------+
|  THÔNG BÁO (3 chưa đọc)            [Đọc tất cả]    |
|----------------------------------------------------|
|  🔴 Nguyễn Văn B đã gửi yêu cầu gia hạn deadline   |
|     Task: "Viết Auth API" - Lý do: Chờ tài liệu    |
|     10 phút trước                                  |
|----------------------------------------------------|
|  🔴 Bạn được phân công vào task mới:               |
|     "Thiết kế giao diện Kanban"                    |
|     1 giờ trước                                    |
|----------------------------------------------------|
|  ⚪ PM Nam Đỗ đã duyệt hạn mới cho task #98        |
|     Hôm qua lúc 15:30                              |
+----------------------------------------------------+
```

---

### 2.5 Tab Quản Lý Tài Liệu Dự Án (Project Documents Tab)

* **URL**: `/projects/:id` (Tab: *Tài Liệu*)

```text
+-----------------------------------------------------------------------------------+
|  Dự án: ERP DOANH NGHIỆP                                                          |
|  Tabs: [ Bảng Kanban ] [ Danh Sách ] [ Thành Viên ] [ TÀI LIỆU ] [ Roadmap ]      |
|-----------------------------------------------------------------------------------|
|  +-----------------------------------------------------------------------------+  |
|  |             📂 KÉO THẢ TÀI LIỆU VÀO ĐÂY HOẶC CLICK ĐỂ TẢI LÊN                |  |
|  |      Hỗ trợ định dạng PDF, Word, Excel, PowerPoint, Ảnh, ZIP (Tối đa 20MB)   |  |
|  +-----------------------------------------------------------------------------+  |
|                                                                                   |
|  DANH SÁCH TÀI LIỆU (Đã tải lên: 4 file):                                          |
|  +----+------------------------+----------+---------------+------------+--------+ |
|  |Loại| Tên tài liệu           | Dung lượng| Người tải lên | Ngày tải   |Thao tác| |
|  +----+------------------------+----------+---------------+------------+--------+ |
|  | 📄 | Dac_Ta_Yeu_Cau_SRS.pdf | 2.4 MB   | Nam Đỗ (PM)   | 05/10/2026 | [⬇] [🗑]| |
|  | 📊 | Ke_Hoach_Tien_Do.xlsx  | 540 KB   | Nam Đỗ (PM)   | 04/10/2026 | [⬇] [🗑]| |
|  | 🖼️ | Wireframe_Mockup.png   | 1.8 MB   | Mai Anh (Mem) | 03/10/2026 | [⬇] [🗑]| |
|  | 🗜️ | Source_Design.zip      | 14.2 MB  | Hoàng Long    | 02/10/2026 | [⬇] [🗑]| |
|  +----+------------------------+----------+---------------+------------+--------+ |
+-----------------------------------------------------------------------------------+
```

---

## 3. TRẢI NGHIỆM TƯƠNG TÁC (MICRO-INTERACTIONS & FEEDBACK)

1. **Kéo thả mượt mà trên Kanban**:
   - Thẻ task khi được kéo sẽ có hiệu ứng nâng nhẹ (box-shadow nổi lên).
   - Vùng thả (Drop target) đổi màu nền để báo hiệu vị trí hợp lệ.
   - Thả card thành công $\rightarrow$ Gửi API cập nhật ngầm, hiển thị thông báo thành công dạng Toast nhỏ gọn ở góc màn hình.
2. **Realtime Indicator**:
   - Khi có thành viên khác vừa đổi trạng thái task hoặc thêm bình luận, thẻ task tự động cập nhật vị trí kèm hiệu ứng nhấp nháy viền nhẹ màu xanh (Pulse effect) để người dùng chú ý mà không gây giật lag trang.
3. **Phản hồi tức thời với Form Validation**:
   - Báo lỗi ngay bên dưới input khi sai format email, mật khẩu quá ngắn hoặc ngày kết thúc nhỏ hơn ngày bắt đầu.
