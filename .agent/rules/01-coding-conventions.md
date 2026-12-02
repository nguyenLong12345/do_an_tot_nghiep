# Rule 01: Quy Chuẩn Viết Code (Coding & Naming Conventions)

Quy định này áp dụng cho toàn bộ codebase (cả Frontend và Backend). Mọi vi phạm sẽ bị Husky, ESLint hoặc TypeScript Compiler chặn lại trước khi commit.

---

## 1. Quy Tắc Đặt Tên (Naming Conventions)

* **Tên File & Thư mục**: Bắt buộc dùng `kebab-case`.
  * *Hợp lệ*: `user-profile.controller.ts`, `task-card.tsx`, `auth-service.ts`.
  * *Không hợp lệ*: `UserProfile.tsx`, `taskCard.ts`, `auth_service.ts`.
* **Tên React Component**: Đặt theo `PascalCase`, nhưng **tên file vẫn là kebab-case**.
  * *Ví dụ*: File `base-button.tsx` chứa `export const BaseButton: React.FC<Props> = ...`.
* **Tên Biến & Hàm**: Bắt buộc dùng `camelCase`.
  * *Ví dụ*: `getUserList()`, `isProjectActive`, `handleDeleteTask()`.
* **Tên Hằng Số Toàn Cục**: Bắt buộc dùng `UPPER_SNAKE_CASE`.
  * *Ví dụ*: `MAX_RETRY_COUNT`, `DEFAULT_PAGE_SIZE`, `JWT_EXPIRES_IN`.
* **Tên Class, Interface, Type, Enum**: Bắt buộc dùng `PascalCase`.
  * *Ví dụ*: `class UserService`, `interface TaskResponse`, `enum TaskStatus`.

---

## 2. Quy Tắc Kiểu Dữ Liệu (Typing)

* **Tuyệt đối cấm sử dụng `any`**:
  * Mọi tham số, biến và kết quả trả về của hàm đều phải được định kiểu rõ ràng.
  * Nếu chưa xác định được kiểu dữ liệu ở thời điểm hiện tại, dùng `unknown` và kiểm tra kiểu (type narrowing) trước khi sử dụng.
* **Không dùng Magic Number & Magic String**:
  * Không so sánh trực tiếp số/chuỗi mang ý nghĩa nghiệp vụ (ví dụ: `if (status === 2)` hay `if (role === 'admin')`).
  * Phải định nghĩa `Enum` hoặc `Const Object` (ví dụ: `if (status === TaskStatus.DONE)`).
  * Ngoại trừ các số cơ bản tính toán hiển nhiên như `0`, `1`, `-1`.

---

## 3. Ranh Giới Kiến Trúc (Module Boundaries)

* Code ở tầng dùng chung (`common/`, `utils/`, `lib/`) **tuyệt đối không được import** code từ tầng nghiệp vụ (`modules/`, `features/`, `pages/`).
* Các component dùng chung ở `components/base/` **không được import** từ `components/features/` hoặc `pages/`.
* Mọi vi phạm import sai chiều sẽ bị `eslint-plugin-boundaries` bắt lỗi.

---

## 4. Tránh Hard-Code & Chuẩn Hóa Hiển Thị (UI/UX Conventions)

* **Frontend**:
  * Không hard-code mã màu hex/rgb (`#1890ff`, `rgb(...)`) trực tiếp trong style nội tuyến (inline style) hay class tùy tiện. Phải dùng Token từ theme Ant Design hoặc biến CSS.
  * Không hard-code các chuỗi văn bản UI ở nhiều nơi; tách biệt để phục vụ tính năng đa ngôn ngữ `i18n` (Việt / Anh).
  * **Cấu hình Form bắt buộc**: Mọi `<Form>` của Ant Design phải luôn đặt `requiredMark={false}` để triệt tiêu dòng chú thích tự động `(option)` / `(Tùy chọn)`.
  * **Ẩn ID kỹ thuật thô**: Không hiển thị `#id`, mã tài khoản, hoặc mã task (`#TASK-xxx`) trên giao diện người dùng cuối trừ khi có yêu cầu đặc tả nghiệp vụ riêng.
  * **Cột thời hạn Task**: Chỉ hiển thị ngày/giờ hạn hoàn thành (`dueDate`), không cần hiển thị ngày bắt đầu làm chật chội bảng.
  * **Chuẩn hiển thị Danh tính & Avatar (`UserAvatar`)**: Component `<UserAvatar>` mặc định đã render ảnh đại diện, tên (`fullName`, mặc định `showName={true}`) và chức vụ/email (`subtitle`). Tuyệt đối KHÔNG render thẻ Text/span tên song song với `UserAvatar` mà quên đặt `showName={false}`, vì sẽ gây trùng lặp tên 2 lần và làm bóp nghẹt độ rộng cột Table, dẫn đến chữ rớt dòng từng ký tự theo chiều dọc (`vertical text wrapping`). Khi hiển thị trong cột Table, ưu tiên dùng trực tiếp `<UserAvatar fullName={...} avatarUrl={...} subtitle={...} size="small" />` và cấp đủ width cho cột (200-240px).
* **Backend**:
  * Không hard-code các giá trị cấu hình nhạy cảm (JWT secret, DB host, DB password, mail credentials). Luôn đọc từ `ConfigService` hoặc biến môi trường `.env`.
  * Mật khẩu khởi tạo mặc định khi tạo tài khoản nhân sự mới là `123456` (được định nghĩa trong constants của hệ thống).
  * Đường dẫn lưu trữ tĩnh avatar được quy chuẩn qua `process.cwd()` kết hợp thư mục `uploads/avatars/`.

---

## 5. Quy Trình Kiểm Tra & Xác Thực Mã Nguồn

Trước khi kết thúc bất kỳ tác vụ nào, Agent bắt buộc phải kiểm tra qua các cổng:
1. **Frontend**:
   * Kiểm tra cú pháp và rà soát lint: Chạy `npm run lint` (`oxlint`).
   * Kiểm tra kiểu dữ liệu TypeScript & Vite bundle: Chạy `npm run build` (`tsc -b && vite build`).
2. **Backend**:
   * Kiểm tra cú pháp và chuẩn mã nguồn: Chạy `npm run lint` (`eslint`).
   * Kiểm tra biên dịch NestJS: Chạy `npm run build` (`nest build`).
3. Định dạng mã nguồn thống nhất bằng Prettier khi cần thiết.
4. Cập nhật bản đồ quan hệ mã nguồn [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) nếu có thay đổi về Entity, DTO, Endpoint REST, Service hoặc UI Component.
