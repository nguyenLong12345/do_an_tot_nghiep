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
  * Không để xuất hiện chữ `(option)` / `(Tùy chọn)` trên Form. Các trường bắt buộc điền phải có dấu sao đỏ `*` rõ ràng (không dùng `requiredMark={false}` vì sẽ làm mất dấu sao đỏ).
  * Không tạo các nút thừa thãi gây rối thị giác: nút "Làm mới" (refresh) tràn lan, nút "Khôi phục ban đầu" (reset), nút "Quay lại hồ sơ".
  * Không hiển thị ID kỹ thuật thô (`#id`, mã task, mã tài khoản). Cột thời hạn task chỉ hiển thị hạn hoàn thành (`dueDate`).
  * Không render tên hoặc thông tin người dùng trùng lặp cạnh `<UserAvatar />`: Component `<UserAvatar>` mặc định tự render Avatar + Họ tên (`showName=true`) + Subtitle. Tuyệt đối không đặt thêm `<Text>`, `<span>` tên cạnh `<UserAvatar>` trừ phi đã truyền `showName={false}`.
  * Không để chữ trong cột bảng bị rớt dòng từng ký tự theo chiều dọc (`vertical text wrapping`). Cột danh tính (User, Member, Actor) phải có độ rộng tối thiểu 200px - 240px.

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

Không để text bị wrap từng ký tự theo chiều dọc.

### Quy tắc hiển thị danh tính (Avatar & Họ tên) trong Table:
- Component `<UserAvatar>` mặc định đã tự động hiển thị cả Avatar ảnh đại diện, họ tên (`fullName`) và phụ đề chức vụ/email (`subtitle`) với `nowrap`, `ellipsis` và khoảng cách chuẩn.
- **TUYỆT ĐỐI CẤM**:
  * Cấm bọc `<Space><UserAvatar fullName={name} /><Text>{name}</Text></Space>` hoặc `<Space><UserAvatar fullName={name} /><div><Text>{name}</Text><Text>{email}</Text></div></Space>`. Lỗi này làm lặp lại tên người dùng 2 lần, chiếm hết chiều rộng cột và khiến phần text thứ hai bị ép về 0px, dẫn đến **chữ bị rớt dòng từng ký tự theo chiều dọc** (như `N-g-u-y-ễ-n...`).
- **Cách hiển thị CHUẨN trong cột Table**:
  * **Cách 1 (Khuyên dùng - Render tự động qua UserAvatar)**:
    ```tsx
    render: (_: any, record: YourItem) => (
      <UserAvatar
        fullName={record.user?.fullName || 'Hệ thống'}
        avatarUrl={record.user?.avatarUrl}
        subtitle={record.user?.email}
        role={record.user?.role}
        size="small"
      />
    )
    ```
    Cột này phải đặt `width: 200` đến `width: 240`.
  * **Cách 2 (Khi bắt buộc custom layout phức tạp bên ngoài)**:
    BẮT BUỘC phải truyền `showName={false}` vào `<UserAvatar showName={false} size={...} />`.

---

## 9. Forms & Inputs

- Các trường bắt buộc điền phải có dấu sao đỏ `*` rõ ràng. Không để xuất hiện dòng `(option)` / `(Tùy chọn)`. Không dùng `requiredMark={false}` vì sẽ ẩn mất dấu sao đỏ của các trường bắt buộc.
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
7. Đảm bảo Table columns không có lỗi lặp lại text bên cạnh `<UserAvatar>` và không có bất kỳ cột nào bị rớt dòng từng ký tự theo chiều dọc.