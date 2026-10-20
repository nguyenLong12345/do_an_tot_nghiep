# Rule 02: Tiêu Chuẩn Kiến Trúc Backend NestJS

Tài liệu này định hình cấu trúc, luồng xử lý và tiêu chuẩn thiết kế API cho Backend NestJS.

---

## 1. Mô Hình Kiến Trúc (Layered & Module-based)

Backend tuân thủ kiến trúc phân tầng kết hợp chia theo Module:

```text
Controller (Nhận Request, Validate DTO, Routing, Swagger)
    ↓
Service (Xử lý Business Logic, Phân quyền thao tác dữ liệu)
    ↓
Repository / TypeORM (Truy vấn CSDL MySQL)
    ↓
MySQL Database
```

* **Controller**: Chỉ làm nhiệm vụ điều phối (dispatch), gán decorators `@ApiTags`, `@ApiOperation`, `@UseGuards`. Không nhét logic nghiệp vụ vào Controller.
* **Service**: Chứa toàn bộ business rules. Nếu thao tác nhiều bảng dữ liệu có ràng buộc, bắt buộc dùng TypeORM Transaction (`QueryRunner` hoặc `dataSource.transaction`).
* **Repository**: Sử dụng Repository Pattern chuẩn của TypeORM thông qua `@InjectRepository()`.

---

## 2. Cấu Trúc Chuẩn Của Một Module

Mỗi tính năng là một module riêng biệt nằm trong `src/modules/<feature-name>/`:

```text
src/modules/<feature-name>/
├── dto/                          # Chứa Create/Update DTO và Response DTO
│   ├── create-<feature>.dto.ts
│   └── update-<feature>.dto.ts
├── entities/                     # TypeORM Entity (nếu module sở hữu bảng riêng)
│   └── <feature>.entity.ts
├── <feature>.controller.ts       # REST Controller
├── <feature>.service.ts          # Business Service
└── <feature>.module.ts           # NestJS Module
```

Sau khi tạo xong, phải đăng ký module vào [app.module.ts](file:///d:/project-htqlcv/code/backend/src/app.module.ts).

---

## 3. Xác Thực (Authentication) & Phân Quyền (Authorization)

* **Authentication**: Sử dụng JWT (`JwtAuthGuard`) qua header `Authorization: Bearer <token>`.
* **Phân quyền 3 Role chính & Ràng buộc nghiệp vụ**:
  1. `Admin`:
     * Toàn quyền quản trị trên toàn bộ hệ thống (User, Project, Task, Report, Activity Log).
     * **Không nhận task**: Backend chặn không cho phép giao việc (assign) cho Admin.
     * **Không gán vào dự án**: Backend chặn không thêm Admin vào danh sách thành viên dự án (`ProjectMember`) vì Admin đã có toàn quyền truy cập mặc định.
     * **Tạo tài khoản nhân sự**: Mật khẩu khởi tạo luôn mặc định là `123456`, không truyền mật khẩu tùy ý từ client.
     * **Kiểm duyệt**: Admin có quyền xóa bất cứ comment nào trong mọi task và duyệt gia hạn deadline của bất kỳ task nào.
  2. `Project Manager (PM)`:
     * Quản lý dự án được giao làm Quản lý chính (Project Manager).
     * Khi thêm người dùng có role hệ thống PM vào dự án, hệ thống **tự động cấp vai trò dự án `LEAD`**.
     * **Quyền hạn LEAD**: Quản lý task, chỉnh sửa task, tạo roadmap/milestone.
     * **Gia hạn deadline**: Vai trò LEAD **không được gửi đơn xin gia hạn deadline** (vì LEAD có thẩm quyền trực tiếp chỉnh sửa hạn chót task).
     * **Xét duyệt gia hạn**: PM/LEAD chính của dự án có toàn quyền Chấp thuận (`APPROVED`) hoặc Từ chối (`REJECTED`) đơn gia hạn của Member.
     * **Kiểm duyệt bình luận**: PM/LEAD chính có quyền xóa bất kỳ bình luận nào trong các task thuộc dự án mình quản lý.
  3. `Member`:
     * Khi thêm người dùng có role hệ thống Member vào dự án, hệ thống **tự động cấp vai trò dự án `MEMBER`**.
     * Xem các dự án tham gia, thực thi và cập nhật trạng thái các task được giao cho mình.
     * Có quyền gửi đơn xin gia hạn deadline khi task của mình có nguy cơ trễ hạn.
     * Không có thẩm quyền xét duyệt gia hạn deadline.
     * Bình luận và phản hồi (reply) trong task; chỉ được phép xóa bình luận do chính mình viết.
* **Resource Ownership Guard**:
  * Khi Member hoặc PM cập nhật tài nguyên, Service/Guard phải kiểm tra user có quyền trên project/task đó không trước khi thực thi. Không chỉ kiểm tra role mà phải kiểm tra quyền sở hữu (ownership).

---

## 4. DTO & Validation

* Sử dụng `class-validator` và `class-transformer` cho mọi DTO đầu vào.
* Mọi trường trong DTO phải có decorator validation rõ ràng (ví dụ: `@IsString()`, `@IsNotEmpty()`, `@IsOptional()`, `@IsEnum()`, `@IsDateString()`).
* Luôn bật `ValidationPipe` toàn cục với `{ whitelist: true, forbidNonWhitelisted: true }`.

---

## 5. Tài Liệu API Chuẩn (Swagger / OpenAPI)

* Mọi Controller phải có `@ApiTags('<Tên Module>')` và `@ApiBearerAuth()`.
* Mọi Endpoint phải có:
  * `@ApiOperation({ summary: 'Mô tả ngắn gọn chức năng' })`.
  * `@ApiResponse({ status: 200/201, description: '...' })`.
  * `@ApiResponse({ status: 400/401/403/404, description: '...' })`.
* Mọi trường trong DTO cần có `@ApiProperty()` hoặc `@ApiPropertyOptional()`.

---

## 6. Phân Biệt Các Khái Niệm Domain Trọng Yếu

* **Notification vs Activity Log**:
  * `Notification`: Bảng lưu thông báo gửi tới từng cá nhân cụ thể, phát realtime qua Socket.IO (ví dụ: "Bạn vừa được assign task X", "Yêu cầu gia hạn của bạn được duyệt").
  * `Activity Log`: Bảng audit trail ghi vết lịch sử hoạt động của project (ví dụ: "User A đã chuyển task X sang DONE"). Không gộp 2 bảng này thành một.
* **Roadmap vs Milestone**:
  * `Roadmap`: Kế hoạch giai đoạn tổng quan dài hạn.
  * `Milestone`: Cột mốc tiến độ cụ thể trong roadmap.
* **Deadline Extension**:
  * Yêu cầu gia hạn của Member ở trạng thái `PENDING`. Chỉ khi PM hoặc Admin `APPROVED` thì mới cập nhật `dueDate` của Task.

---

## 7. Quản Lý Tệp Tĩnh & Lưu Trữ Cục Bộ (Local File Uploads)

* **Upload Avatar**:
  * Sử dụng `FileInterceptor` của NestJS (`multipart/form-data`) tại endpoint `POST /api/v1/users/profile/avatar`.
  * Xác thực: Giới hạn dung lượng tối đa 5MB (`MAX_AVATAR_SIZE_BYTES = 5242880`), chỉ chấp nhận file ảnh (`image/*`).
  * Lưu trữ: Ghi file trực tiếp vào thư mục `code/backend/uploads/avatars/`. Định danh file chuẩn hóa `avatar-<userId>-<timestamp>-<random>.<ext>` để tránh trùng lặp và xung đột cache.
* **Phục vụ tĩnh (Static Serving)**:
  * Backend khởi tạo bằng `NestExpressApplication`, cấu hình:
    ```typescript
    app.useStaticAssets(join(process.cwd(), 'uploads'), {
      prefix: '/uploads/',
    });
    ```
* **Dọn dẹp file cũ (Disk Cleanup)**:
  * Khi cập nhật ảnh đại diện mới, Service phải kiểm tra file ảnh cũ trong `uploads/avatars/` và gọi `fs.promises.unlink` xóa bỏ khỏi đĩa để chống rác server.
* **Khai báo kiểu Multer an toàn**:
  * Không cài đặt `@types/multer` độc lập nếu gây xung đột peer dependency; sử dụng declaration file an toàn tại `src/types/multer.d.ts`.

---

## 8. Truy Vết Mã Nguồn & Bản Đồ Phụ Thuộc (Code Graph)

* Mọi Module, Entity, DTO, Controller và Service mới phải được đồng bộ vào [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md).
* Trước khi sửa logic hoặc fix lỗi nghiệp vụ tại tầng Backend, Agent bắt buộc phải tra cứu sơ đồ Code Graph để nắm rõ các phụ thuộc từ CSDL đến API endpoint và phía Client.

