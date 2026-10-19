---
trigger: always_on
---

# Rule 04: UI Design System

## 1. Design Direction

Phong cách:
- Modern Enterprise
- Professional
- Clean
- Minimal
- Information-dense
- B2B Project Management (tương tự Linear, Stripe, Jira)

Tuyệt đối KHÔNG thiết kế theo phong cách:
- Glassmorphism
- Excessive gradients
- Excessive rounded cards
- Heavy shadows
- Decorative dashboard
- Generic AI dashboard template / AI Code Syndrome:
  * Không nhồi nhét icon `prefix` trang trí bên trong các ô nhập liệu chuẩn (Họ tên, SĐT, Email, Password...).
  * Không chèn icon màu sắc sặc sỡ phía trước tiêu đề Card, Modal, Section.
  * Không chèn icon trang trí vào các Tag vai trò (`<CrownOutlined />`, `<UserOutlined />`).
  * Không để xuất hiện chữ `(option)` / `(Tùy chọn)` trên Form. Mọi `<Form>` phải đặt `requiredMark={false}`.
  * Không tạo các nút thừa thãi gây rối thị giác: nút "Làm mới" (refresh) tràn lan, nút "Khôi phục ban đầu" (reset), nút "Quay lại hồ sơ".
  * Không hiển thị ID kỹ thuật thô (`#id`, mã task, mã tài khoản). Cột thời hạn task chỉ hiển thị hạn hoàn thành (`dueDate`).

---

## 2. UI Library

- Sử dụng Ant Design làm UI library chính.
- Ưu tiên component có sẵn của Ant Design.
- Không tự tạo lại component nếu Ant Design đã cung cấp.
- Không sử dụng thêm UI library khác.

---

## 3. Color System

Sử dụng Ant Design Design Tokens.

- Primary: màu xanh dương
- Success: trạng thái hoàn thành (`DONE`, `APPROVED`)
- Processing: đang thực hiện (`IN_PROGRESS`)
- Warning: đang chờ (`PENDING`)
- Error: lỗi/quá hạn/từ chối (`OVERDUE`, `REJECTED`, `HIGH`)
- Default: chưa bắt đầu (`TODO`)

Không hard-code màu hex/rgb.
Tuân thủ Rule 01.

---

## 4. Border Radius

Sử dụng border radius thống nhất.

- Default: 8px
- Small control: 6px
- Large container: 8px
- Không sử dụng border-radius tùy tiện.

---

## 5. Shadows

- Ưu tiên border/subtle separation.
- Chỉ sử dụng shadow nhẹ cho:
  - Dropdown
  - Modal
  - Popover
  - Floating elements
  - Card quan trọng nếu cần

Không dùng shadow nặng cho mọi Card.

---

## 6. Cards & Sections

Không biến mọi section thành Card.

Card chỉ dùng khi:
- Nhóm một tập dữ liệu liên quan.
- Statistic.
- Kanban task.
- Nội dung cần tách khỏi background.

Các section thông thường ưu tiên layout phẳng.
Tiêu đề Card phải là text thuần túy, không kèm icon màu mè.

---

## 7. Layout

### Sidebar

- Có thể collapse.
- Chiều rộng ổn định.
- Menu được nhóm theo chức năng.
- Không để sidebar chiếm quá nhiều diện tích.

### Header

- Compact.
- Chứa:
  - Collapse sidebar
  - Notification
  - User profile (tích hợp `UserAvatar`)

### Content

- Có page title.
- Có mô tả ngắn khi cần.
- Không tạo khoảng trắng lớn không có mục đích.

---

## 8. Tables

Tables phải ưu tiên khả năng đọc dữ liệu.

- Không để column quan trọng bị co quá nhỏ.
- Name/Email phải có minimum width.
- Sử dụng ellipsis + Tooltip cho text dài.
- Dùng horizontal scroll khi cần.
- Luôn có pagination khi dữ liệu lớn.
- Actions column có width cố định.
- Cột thời hạn Task: Chỉ hiển thị ngày/giờ kết thúc (`dueDate`).
- Ẩn hoàn toàn cột hoặc nhãn mã task (`#TASK-xxx`) kỹ thuật.

Không để text bị wrap từng ký tự.

---

## 9. Forms & Inputs

- Mọi `<Form>` Ant Design phải cấu hình `requiredMark={false}` để triệt tiêu dòng `(option)` / `(Tùy chọn)`.
- Các trường nhập liệu cơ bản (Họ tên, Số điện thoại, Email, Mật khẩu...) **không dùng prefix icon** trang trí.
- Bỏ các nút "Khôi phục ban đầu" (reset) thừa thãi, chỉ giữ các action cần thiết (Lưu, Hủy).

---

## 10. Dashboard

Dashboard phải cung cấp thông tin hữu ích.

Không được chỉ có statistic cards và một vùng trắng lớn.

Nên ưu tiên:
- Project overview
- Task statistics
- Project progress
- Upcoming deadlines
- Overdue tasks
- Recent activity
- Relevant summaries

---

## 11. Typography

- Page title: rõ ràng, không quá lớn.
- Section title: phân cấp rõ.
- Body text: dễ đọc.
- Metadata: nhỏ hơn body.
- Không dùng quá nhiều font weight.

---

## 12. Spacing

Sử dụng spacing nhất quán theo Ant Design:
- 8px
- 12px
- 16px
- 24px
- 32px

---

## 13. Responsive

- Desktop-first vì đây là hệ thống quản trị doanh nghiệp.
- Table phải xử lý overflow.
- Sidebar phải collapse.
- Không để nội dung bị tràn ngang ngoài ý muốn.

---

## 14. Component Consistency

Một loại UI chỉ nên có một cách thể hiện:
- Button primary phải thống nhất.
- Page header thống nhất.
- Filter bar thống nhất.
- Table action thống nhất.
- Status tag thống nhất.
- Empty state thống nhất.
- Avatar sử dụng `UserAvatar` để đồng bộ URL avatar cục bộ `/uploads/...`.

---

## 15. Before Finishing

Agent phải:
1. Kiểm tra component dùng chung.
2. Tái sử dụng design token.
3. Kiểm tra layout hiện tại.
4. Đảm bảo Form không có `(option)` / `(Tùy chọn)`.
5. Đảm bảo Input không có icon trang trí AI.
6. Kiểm tra visual consistency với các page khác.