---
name: feature-workflow
description: >-
  Use this skill when developing an end-to-end feature across backend and frontend,
  such as implementing a new module, adding task management, project comments,
  deadline extension requests, or roadmap views.
---

# Feature Workflow Runbook (End-to-End Implementation)

Runbook này hướng dẫn quy trình 12 bước chuẩn hóa khi phát triển một tính năng hoàn chỉnh từ CSDL đến Giao diện theo Section 27 trong [docs/project.md](file:///d:/project-htqlcv/docs/project.md).

---

## Các Bước Triển Khai Tính Năng

```text
Requirement & Tra cứu Code Graph (docs/codegraph.md)
    ↓
Database / Entity (TypeORM)
    ↓
DTO / Validation (class-validator)
    ↓
Repository / TypeORM Queries
    ↓
Service (Business Logic & Authorization)
    ↓
Controller (Routing & Guards)
    ↓
Swagger Documentation
    ↓
Socket.IO Gateway (Nếu có realtime)
    ↓
Frontend Service (Axios API Call)
    ↓
Custom Hook / State Management
    ↓
UI Component / Page (Ant Design)
    ↓
Đăng ký Router & Menu
    ↓
Đồng bộ Code Graph (docs/codegraph.md)
    ↓
Test & Lint Check (npm run lint & npm run build)
```

---

### Bước 1: Khảo sát & Phân tích Requirement
1. **Tra cứu Code Graph**: Mở file [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) để xác định sơ đồ quan hệ và chuỗi file liên quan (`Entity ↔ DTO ↔ Service ↔ Controller ↔ Client API ↔ UI Component`).
2. Đọc lại mục tương ứng trong [docs/project.md](file:///d:/project-htqlcv/docs/project.md) và tài liệu trong [docs/](file:///d:/project-htqlcv/docs/).
3. Xác định các vai trò được phép tương tác: `Admin`, `PM`, hay `Member`.
4. Kiểm tra xem đã có model, table hoặc API tương tự nào trong codebase chưa để tái sử dụng.

### Bước 2: Thiết kế Entity & Migration (TypeORM)
1. Tạo/cập nhật file Entity trong `code/backend/src/modules/<feature>/entities/` hoặc `code/backend/src/database/entities/`.
2. Định nghĩa các quan hệ (`@ManyToOne`, `@OneToMany`, `@ManyToMany`) chính xác.
3. Luôn có các cột quản lý: `id`, `createdAt`, `updatedAt`, và `status` (nếu có).

### Bước 3: Xây dựng DTO & Validation
1. Tạo file DTO trong `code/backend/src/modules/<feature>/dto/`:
   * `create-<feature>.dto.ts`
   * `update-<feature>.dto.ts`
   * `query-<feature>.dto.ts` (nếu có lọc/phân trang)
2. Thêm decorators từ `class-validator` cho từng trường. Không bỏ sót validation đầu vào.
3. Gắn decorator `@ApiProperty()` của Swagger để phục vụ tài liệu hóa.

### Bước 4: Xây dựng Service
1. Inject Repository bằng `@InjectRepository(<Entity>)`.
2. Viết các phương thức CRUD và nghiệp vụ cốt lõi.
3. **Tuân thủ các ràng buộc phân quyền & nghiệp vụ trọng yếu**:
   * **Ràng buộc Admin**: Không giao việc (assign task) cho Admin (`Cannot assign task to Admin`). Không gán Admin vào danh sách thành viên dự án (`ProjectMember`).
   * **Tự động cấp role dự án**: Khi add user vào dự án, nếu user có role hệ thống PM $\rightarrow$ tự động cấp `LEAD`; nếu user có role Member $\rightarrow$ tự động cấp `MEMBER` (không chọn thủ công).
   * **Gia hạn deadline**: Chặn role `LEAD` xin gia hạn deadline cho task của mình (LEAD trực tiếp sửa task); chỉ Admin và LEAD chính của dự án mới có thẩm quyền Chấp thuận/Từ chối gia hạn.
   * **Kiểm duyệt bình luận**: Admin và LEAD chính của dự án có quyền xóa bất cứ comment nào trong task của dự án; Member chỉ được xóa comment của mình.
   * **Tài khoản mới**: Mật khẩu mặc định khởi tạo luôn là `123456`.
4. Nếu thay đổi nhiều bảng, dùng Transaction (`dataSource.transaction`).

### Bước 5: Xây dựng Controller & Guards
1. Tạo `<feature>.controller.ts`.
2. Gắn `@UseGuards(JwtAuthGuard, RolesGuard)` và decorator `@Roles(...)`.
3. Trả về format dữ liệu chuẩn mực, không leak thông tin nhạy cảm.

### Bước 6: Swagger Documentation
1. Gắn `@ApiTags('<Feature>')` và `@ApiBearerAuth()`.
2. Mô tả `@ApiOperation({ summary: '...' })` và `@ApiResponse` cho từng endpoint.

### Bước 7: Kích hoạt Realtime & Activity Log (Nếu áp dụng)
1. Nếu là hành động cần thông báo tức thời (ví dụ: gán task, duyệt deadline):
   * Gửi event qua Socket.IO Gateway tới người nhận.
   * Lưu một bản ghi vào bảng `Notification` cho người nhận.
2. Nếu là hành động cần ghi nhận dòng sự kiện:
   * Lưu một bản ghi vào bảng `ActivityLog` với mô tả hành động của người thực hiện.

### Bước 8: Xây dựng Frontend Service
1. Tạo file `src/services/<feature>.service.ts` trong `code/frontend`.
2. Sử dụng Axios client đã cấu hình sẵn để gọi các endpoint REST.
3. Khai báo kiểu TypeScript cho payload và response trong `src/types/`.

### Bước 9: Xây dựng Hook & Quản lý State
1. Viết custom hook hoặc xử lý state với React hooks.
2. Quản lý trạng thái `loading`, `error`, và `data`.

### Bước 10: Xây dựng UI Component / Page (Ant Design chuẩn B2B Modern Enterprise)
1. Sử dụng các component Ant Design: `Table`, `Form`, `Modal`, `Button`, `Tag`, `Badge`.
2. **Tuân thủ quy chuẩn thiết kế sạch B2B (Rule 04)**:
   * Mọi `<Form>` luôn đặt `requiredMark={false}` để triệt tiêu `(option)` / `(Tùy chọn)`.
   * Không chèn icon `prefix` trang trí vào các ô input chuẩn (Họ tên, SĐT, Email, Password).
   * Tiêu đề Card / Modal là văn bản thuần túy, không gắn icon màu sắc sặc sỡ.
   * Bỏ các nút thừa: không tạo nút "Làm mới", nút "Khôi phục ban đầu", nút "Quay lại hồ sơ".
   * Ẩn hoàn toàn mã ID kỹ thuật thô (`#id`, mã task). Cột thời hạn task chỉ hiển thị `dueDate`.
   * Sử dụng component `UserAvatar` hoặc helper `getAvatarUrl` để hiển thị avatar tải lên cục bộ.
3. Hiển thị thông báo bằng `message.success()` hoặc `notification.error()` của antd.

### Bước 11: Đăng ký Router & Menu
1. Khai báo route trong `src/routes/index.tsx`.
2. Thêm mục vào Sidebar/Navigation tương ứng với quyền của User (`Admin`, `PM`, `Member`).

### Bước 12: Đồng Bộ Code Graph
1. Mở file [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md).
2. Bổ sung các Entity, DTO, Service, Controller, Socket Event, Frontend Service và UI Component mới vừa tạo vào sơ đồ module và bảng Tra Cứu Nhanh (Traceability Matrix).
3. Đảm bảo bản đồ quan hệ luôn phản ánh chính xác 100% hiện trạng codebase.

### Bước 13: Kiểm Tra Toàn Diện & Dọn Dẹp (Lint & Build Check)
1. **Frontend**:
   * Chạy `npm run lint` (`oxlint`): Đảm bảo 0 warnings, 0 errors.
   * Chạy `npm run build` (`tsc -b && vite build`): Đảm bảo biên dịch thành công.
2. **Backend**:
   * Chạy `npm run lint` (`eslint`): Đảm bảo 0 warnings, 0 errors.
   * Chạy `npm run build` (`nest build`): Đảm bảo không có lỗi biên dịch.

