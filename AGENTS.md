# AGENTS.md - Quy Tắc Cốt Lõi Dành Cho AI Agent

Tài liệu này là chỉ dẫn cao nhất mà AI Agent **bắt buộc phải tuân thủ** khi đọc, chỉnh sửa hoặc sinh mã nguồn trong toàn bộ dự án.

---

## 1. Bối Cảnh Dự Án

* **Tên đề tài**: Xây dựng hệ thống quản lý công việc và dự án cho doanh nghiệp.
* **Loại hình**: Đồ án tốt nghiệp do **MỘT NGƯỜI PHÁT TRIỂN**.
* **Mục tiêu tối thượng**:
  > **Đúng nghiệp vụ → Code rõ ràng → Kiến trúc nhất quán → Dễ bảo trì → Phù hợp phạm vi đồ án tốt nghiệp.**
* **Triết lý phát triển**:
  * Ưu tiên code đơn giản, dễ đọc, chạy được thực tế.
  * **Tuyệt đối không over-engineering**; không tạo các abstraction/design pattern phức tạp chỉ để "cho đẹp".
  * Luôn tái sử dụng utils, helper, component đã có trong codebase thay vì viết mới.

---

## 2. Công Nghệ Đã Chốt (Bất Di Bất Dịch)

| Tầng | Công nghệ chỉ định |
| :--- | :--- |
| **Frontend** | ReactJS, TypeScript, Ant Design (antd), Axios, React Router, Socket.IO Client, i18n, ESLint |
| **Backend** | NestJS, TypeScript, TypeORM, MySQL, JWT Authentication, Socket.IO, Swagger / OpenAPI, Nodemailer |
| **Kiến trúc**| Layered Architecture kết hợp Module-based Architecture của NestJS |

---

## 3. Danh Sách Những Điều TUYỆT ĐỐI CẤM (Prohibitions)

Agent **không được phép** thực hiện bất kỳ hành vi nào dưới đây:
1. ❌ **Cấm đổi ngôn ngữ**: Luôn dùng **TypeScript**, tuyệt đối không dùng JavaScript hoặc lạm dụng `any`.
2. ❌ **Cấm đổi công nghệ**: Không chuyển sang Next.js, Express, Prisma, Sequelize, MongoDB, Supabase.
3. ❌ **Cấm over-engineering**: Không triển khai Clean/Hexagonal Architecture đầy đủ nếu không được yêu cầu; không tạo Abstract Factory, Adapter, Generic Repositories thừa thãi.
4. ❌ **Cấm phá vỡ kiến trúc**: Không thay đổi cấu trúc thư mục tổng thể của `code/backend` và `code/frontend`.
5. ❌ **Cấm dùng mock data**: Không dùng dữ liệu giả lập (mock) ở frontend khi endpoint backend đã sẵn sàng.
6. ❌ **Cấm dùng Polling**: Tuyệt đối không dùng polling (`setInterval`) cho các tính năng realtime (phải dùng Socket.IO).
7. ❌ **Cấm gộp Notification và Activity Log**: Đây là 2 bảng/domain độc lập. Notification gửi cho cá nhân, Activity Log là audit trail của hệ thống.
8. ❌ **Cấm bỏ qua bảo mật**: Phải kiểm tra phân quyền (Admin, PM, Member) và kiểm tra sở hữu tài nguyên (Resource Ownership Guard) ở backend.
9. ❌ **Cấm hard-code credentials**: Tuyệt đối không lưu DB password, JWT secret, email credentials trong code. Dùng biến môi trường (`.env`).
10. ❌ **Cấm tự ý cài thư viện bừa bãi**: Chỉ thêm dependency khi thực sự cần thiết và các thư viện hiện có không đáp ứng được. Tuyệt đối không cài các gói gây xung đột peer dependency.
11. ❌ **Cấm giao việc hoặc thêm Admin vào dự án**: Admin là quản trị viên hệ thống toàn quyền, không phải nhân sự thực thi. Tuyệt đối không cho phép giao task cho Admin và không thêm Admin vào danh sách thành viên dự án (`ProjectMember`).
12. ❌ **Cấm dùng phong cách "AI Code / Template AI" trên UI**:
    - Không gắn prefix icon trang trí (`UserOutlined`, `MailOutlined`, `LockOutlined`...) trong các ô input chuẩn B2B.
    - Không gắn icon màu sắc trước Card Title hoặc Modal Title. Tiêu đề phải là chuỗi văn bản phân cấp rõ ràng.
    - Các trường bắt buộc điền trên Form phải hiển thị dấu sao đỏ (*). Tuyệt đối không để xuất hiện chú thích `(option)` / `(Tùy chọn)` trên Form. Không dùng `requiredMark={false}` vì sẽ làm mất dấu sao đỏ của các trường bắt buộc.
    - Không thêm các nút thừa gây rối: nút "Làm mới" (refresh) tràn lan, nút "Khôi phục ban đầu" (reset), nút "Quay lại hồ sơ".
    - Không hiển thị ID kỹ thuật thô (`#id`, mã task, mã tài khoản) ra UI người dùng. Cột thời hạn task chỉ hiển thị hạn hoàn thành (`dueDate`).
    - Không render tên/email trùng lặp cạnh component `<UserAvatar>`: `<UserAvatar>` mặc định đã render cả avatar lẫn họ tên (`fullName`, `showName=true`) và subtitle. Tuyệt đối KHÔNG bọc `<UserAvatar>` cùng `<Text>`, `<span>`, `<div>` hiển thị lại tên nếu không đặt `showName={false}`. Trùng lặp này trong các cột Table làm tràn layout và gây ra **lỗi chữ bị rớt dòng từng ký tự theo chiều dọc** (`vertical text wrapping`). Khi hiển thị danh tính trong Table, chỉ dùng `<UserAvatar fullName={...} avatarUrl={...} subtitle={...} size="small" />` và cấp đủ `width: 200-240`.
13. ❌ **Cấm lưu URL avatar bên ngoài khi user upload**: Tệp đại diện phải được upload qua `multipart/form-data`, lưu trữ cục bộ trong thư mục tĩnh `uploads/avatars/` của backend và tự động dọn dẹp file cũ trên đĩa khi cập nhật.
14. ❌ **Cấm mật khẩu khởi tạo tùy tiện**: Khi Admin tạo tài khoản nhân sự mới, mật khẩu mặc định khởi tạo luôn là `123456`.
15. ❌ **Cấm bỏ qua Code Graph**: Tuyệt đối không code "mò mẫm". Bắt buộc phải tra cứu [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) để nắm toàn bộ chuỗi quan hệ End-to-End (`Entity ↔ DTO ↔ Service ↔ Controller ↔ Client API ↔ UI Component`) trước khi code mới hoặc fix bug, và phải cập nhật file này nếu có thay đổi kiến trúc.

---

## 4. Quy Trình Chuẩn Trước Khi Hoàn Thành Code

Trước và trong quá trình thực hiện bất kỳ tác vụ code nào, Agent phải:
1. **Tra cứu Code Graph**: Mở file [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) để xác định vị trí module, các file liên quan và chuỗi phụ thuộc End-to-End.
2. Đọc toàn bộ source code hiện có liên quan trực tiếp đến tác vụ.
3. Kiểm tra `package.json` của frontend và backend để nắm các thư viện và lệnh script đã cài.
4. Kiểm tra file cấu hình môi trường (`.env`, config files).
5. Kiểm tra các TypeORM Entity và quan hệ DB hiện có.
6. Kiểm tra các API endpoint và Swagger docs hiện có.
7. Kiểm tra các Route hiện tại ở frontend.
8. Kiểm tra các modules/features đã hoàn thành và đang hoạt động.
9. Tận dụng các utils/helpers/components có sẵn (ví dụ: `getAvatarUrl`, `UserAvatar`).
10. Xác định rõ phạm vi thay đổi, giữ diff ở mức tối thiểu.
11. **Đồng bộ Code Graph**: Cập nhật lại [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) nếu có thêm/sửa Entity, DTO, Endpoint REST, Socket Event, Client Service hoặc Component/Page mới.
12. **Kiểm tra chất lượng và build trước khi kết thúc**:
    - Frontend: Chạy `npm run lint` (`oxlint`) và `npm run build` (`tsc -b && vite build`).
    - Backend: Chạy `npm run lint` (`eslint`) và `npm run build` (`nest build`).

