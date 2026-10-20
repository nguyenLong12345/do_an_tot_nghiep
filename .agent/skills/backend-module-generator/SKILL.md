---
name: backend-module-generator
description: >-
  Use this skill when scaffolding a new NestJS module, adding new entities, DTOs,
  controllers, or services in the backend directory.
---

# Backend Module Generator Runbook

Runbook này hướng dẫn cách tạo và đăng ký một Module NestJS chuẩn hóa theo Layered Module-based Architecture trong dự án.

---

## 1. Cấu Trúc Thư Mục Tiêu Chuẩn

Tạo thư mục module mới tại `code/backend/src/modules/<module-name>/`:

```text
code/backend/src/modules/<module-name>/
├── dto/
│   ├── create-<module-name>.dto.ts
│   ├── update-<module-name>.dto.ts
│   └── query-<module-name>.dto.ts
├── entities/
│   └── <module-name>.entity.ts
├── <module-name>.controller.ts
├── <module-name>.service.ts
└── <module-name>.module.ts
```

---

## 2. Các Bước Tạo Module

### Bước 1: Khởi Tạo Entity
1. Đặt tên file theo `kebab-case`: `<module-name>.entity.ts`.
2. Định nghĩa class với decorator `@Entity('<table_name>')`.
3. Định nghĩa khóa chính `@PrimaryGeneratedColumn('uuid')` hoặc `increment` tuỳ theo quy chuẩn bảng.
4. Gắn `@CreateDateColumn()` và `@UpdateDateColumn()`.
5. Đăng ký Entity vào `TypeOrmModule.forFeature([<Entity>])` trong module.

### Bước 2: Khởi Tạo DTO
1. Khai báo các class DTO với đầy đủ kiểu dữ liệu TypeScript.
2. Dùng decorator từ `class-validator`:
   * `@IsNotEmpty()`, `@IsString()`, `@IsNumber()`, `@IsOptional()`, `@IsEnum()`, `@IsDateString()`.
3. Gắn decorator `@ApiProperty()` của Swagger cho mọi trường để tự động sinh schema Swagger.

### Bước 3: Khởi Tạo Service
1. Inject repository:
   ```typescript
   constructor(
     @InjectRepository(<Entity>)
     private readonly repository: Repository<<Entity>>,
   ) {}
   ```
2. Cung cấp các hàm CRUD cơ bản: `create`, `findAll`, `findOne`, `update`, `remove`.
3. Ném `NotFoundException`, `BadRequestException`, hoặc `ForbiddenException` có thông báo lỗi rõ ràng khi dữ liệu không hợp lệ.
4. **Kiểm tra ràng buộc nghiệp vụ & Phân quyền cốt lõi**:
   * **Ràng buộc vai trò Admin**: Không giao việc (assign task) cho Admin (`role !== UserRole.ADMIN`). Không gán Admin vào danh sách thành viên dự án (`ProjectMember`).
   * **Tự động cấp role dự án**: Khi gán thành viên vào dự án, nếu user là PM $\rightarrow$ tự động cấp `LEAD`; nếu user là Member $\rightarrow$ tự động cấp `MEMBER`.
   * **Gia hạn deadline**: Chặn vai trò `LEAD` gửi đơn xin gia hạn deadline cho task của mình (LEAD trực tiếp sửa task); chỉ Admin và LEAD chính mới được quyền phê duyệt/từ chối đơn gia hạn.
   * **Kiểm duyệt nội dung (Comments)**: Admin và LEAD chính của dự án có quyền xóa bất cứ comment nào trong task của dự án; Member chỉ xóa comment của mình.
   * **Tạo tài khoản mới**: Mật khẩu mặc định khởi tạo luôn là `123456`.
5. **Xử lý Upload Tệp Tĩnh (nếu có)**:
   * Sử dụng `FileInterceptor` lưu vào `uploads/` (`uploads/avatars/`).
   * Validate mimetype (`image/*`) và dung lượng tối đa 5MB (`MAX_AVATAR_SIZE_BYTES`).
   * Tự động xóa file cũ trên đĩa (`fs.promises.unlink`) khi cập nhật tệp mới.
   * Định nghĩa types sạch sẽ trong `src/types/multer.d.ts`, không cài đặt package types gây xung đột peer dependencies.

### Bước 4: Khởi Tạo Controller
1. Trang trí class bằng:
   * `@ApiTags('<Tên Thẻ Swagger>')`
   * `@Controller('<route-prefix>')`
   * `@UseGuards(JwtAuthGuard, RolesGuard)`
   * `@ApiBearerAuth()`
2. Định nghĩa các method handler với `@Get()`, `@Post()`, `@Patch(':id')`, `@Delete(':id')`.
3. Gắn `@ApiOperation()` và `@ApiResponse()` cho từng route.

### Bước 5: Đóng Gói Module & Đăng Ký Root
1. Định nghĩa `<module-name>.module.ts`:
   * `imports: [TypeOrmModule.forFeature([<Entity>])]`
   * `controllers: [<Controller>]`
   * `providers: [<Service>]`
   * `exports: [<Service>]` (nếu module khác cần gọi tới).
2. Mở file [code/backend/src/app.module.ts](file:///d:/project-htqlcv/code/backend/src/app.module.ts) và thêm module mới vào mảng `imports`.
3. Mở file [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) và cập nhật Module, Entity, Endpoint REST, Service mới vào Code Graph của dự án.

---

## 3. Danh Sách Kiểm Tra (Checklist)

- [ ] Đã tra cứu vị trí module trong [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) trước khi code.
- [ ] Tên file và folder tuân thủ nghiêm ngặt `kebab-case`.
- [ ] Không có kiểu `any` trong code.
- [ ] Controller không chứa logic truy vấn CSDL trực tiếp.
- [ ] DTO được validate đầy đủ và có Swagger properties.
- [ ] Đã kiểm tra phân quyền sở hữu tài nguyên (Resource Ownership Guard).
- [ ] Không cho phép giao việc cho Admin hoặc thêm Admin vào ProjectMember.
- [ ] Module đã được import vào `AppModule`.
- [ ] Đã cập nhật [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) tương ứng.
- [ ] Chạy `npm run lint` (`eslint`) đạt 0 errors, 0 warnings.
- [ ] Chạy `npm run build` (`nest build`) thành công 100%.
