# Lộ Trình Phát Triển Đồ Án Tốt Nghiệp

* **Đề tài**: Xây dựng hệ thống quản lý công việc và dự án cho doanh nghiệp
* **Loại hình**: Đồ án tốt nghiệp đại học (1 người phát triển)
* **Frontend**: ReactJS, TypeScript, Ant Design (antd), Axios, Socket.IO Client, i18n
* **Backend**: NestJS, TypeScript, TypeORM, MySQL, JWT Authentication, Socket.IO, Swagger / OpenAPI, Nodemailer

---

## 1. Sơ Đồ Lộ Trình Tổng Quát

```text
GIAI ĐOẠN 1: KHẢO SÁT & THIẾT KẾ HỆ THỐNG
1. Khảo sát & Phân tích yêu cầu
          ↓
2. Đặc tả yêu cầu phần mềm (SRS)
          ↓
3. Thiết kế hệ thống (SAD) & Thiết kế CSDL (ERD MySQL)
          ↓
4. Thiết kế API Specs (Swagger) & Wireframe UI/UX
          ↓
5. Khởi tạo Project & Cấu hình môi trường (NestJS, React, Husky, ESLint)
          ↓
GIAI ĐOẠN 2: THỰC THI THEO CÁC SPRINT (CODE CUỐN CHIẾU)
6. Sprint 0: Authentication, Forgot Password & User Management
          ↓
7. Sprint 1: Project Management & Project Members
          ↓
8. Sprint 2: Task Management, Kanban Board, Comments & Deadline Extension
          ↓
9. Sprint 3: Roadmap, Milestones & Project Documents (Quản lý tài liệu dự án)
          ↓
10. Sprint 4: Realtime Notifications (Socket.IO) & Activity Logs (Audit Trail)
          ↓
11. Sprint 5: Dashboard (Admin, PM, Member), Reports & Hoàn thiện i18n
          ↓
GIAI ĐOẠN 3: ĐẢM BẢO CHẤT LƯỢNG & ĐÓNG GÓI
12. Testing (Unit Test, Integration Test, UAT & Fix bugs)
          ↓
13. Deployment (Deploy Backend, Frontend & Database lên môi trường Live)
          ↓
GIAI ĐOẠN 4: HOÀN THIỆN BÁO CÁO & BẢO VỆ
14. Hoàn thiện quyển báo cáo đồ án tốt nghiệp
          ↓
15. Chuẩn bị Slide, Kịch bản Demo & Bảo vệ trước Hội đồng
```

---

## 2. Chi Tiết Từng Giai Đoạn & Sản Phẩm Đầu Ra (Deliverables)

### Giai Đoạn 1: Khảo Sát & Thiết Kế Hệ Thống

| Bước | Nội dung công việc | Sản phẩm đầu ra (Deliverables) |
| :--- | :--- | :--- |
| **1. Khảo sát & Phân tích yêu cầu** | Khảo sát bài toán quản trị công việc doanh nghiệp; xác định 3 vai trò (Admin, PM, Member) và 12 module nghiệp vụ. | Tài liệu khảo sát bài toán & phạm vi đề tài. |
| **2. Đặc tả yêu cầu (SRS)** | Viết tài liệu SRS chi tiết: Use Case Diagram, đặc tả Use Case chi tiết, yêu cầu chức năng và phi chức năng. | File `docs/srs.md` hoàn chỉnh. |
| **3. Thiết kế hệ thống (SAD) & CSDL** | Thiết kế kiến trúc Layered Module-based; vẽ sơ đồ ERD chi tiết cho 10+ bảng trong MySQL (TypeORM). | Sơ đồ kiến trúc & File ERD/DDL trong `docs/DB-erd/`. |
| **4. Thiết kế API Specs & UI/UX** | Định nghĩa trước các RESTful endpoints trên Swagger; phác thảo giao diện Wireframe các màn hình chính (Kanban, Project, Dashboard). | Bản thiết kế Swagger API & Wireframe. |
| **5. Khởi tạo Project** | Khởi tạo cấu trúc `code/backend` (NestJS) và `code/frontend` (React + Vite + Antd); cài đặt Husky pre-commit hook, ESLint, Prettier, Types. | Mã nguồn khung chạy được, kiểm thử lint thành công. |

---

### Giai Đoạn 2: Thực Thi Theo Các Sprint (Phát Triển Mã Nguồn)

Mỗi Sprint đều đi trọn vẹn chu trình: **Entity $\rightarrow$ DTO $\rightarrow$ Service $\rightarrow$ Controller $\rightarrow$ Swagger $\rightarrow$ Frontend Service $\rightarrow$ UI Antd $\rightarrow$ Test & Lint**.

| Sprint | Phạm vi & Nghiệp vụ chi tiết | Kết quả đạt được |
| :--- | :--- | :--- |
| **Sprint 0: Auth & Users** | • Đăng nhập với JWT (`JwtAuthGuard`, `RolesGuard`).<br>• Quên mật khẩu qua Email (Nodemailer, token hết hạn sau 15p).<br>• Admin quản lý tài khoản: Tạo PM/Member, kích hoạt/vô hiệu hóa, xem danh sách. | Hoàn thành xác thực, phân quyền 3 role và màn hình quản lý user của Admin. |
| **Sprint 1: Projects & Members** | • CRUD Dự án (Name, Desc, StartDate, DueDate, Status).<br>• Gán và xóa thành viên trong dự án (`ProjectMember`).<br>• PM quản lý dự án được giao, Member xem dự án tham gia. | Màn hình danh sách dự án, chi tiết dự án và modal phân công thành viên. |
| **Sprint 2: Tasks, Kanban, Comments & Deadline Extension** | • CRUD Task (Title, Priority, Assignee, DueDate).<br>• **Kanban Board** kéo thả trạng thái: `TODO`, `IN_PROGRESS`, `DONE`.<br>• Trao đổi bình luận (Comments) trong Task.<br>• Quy trình xin gia hạn deadline (Member gửi request $\rightarrow$ PM duyệt/từ chối $\rightarrow$ Cập nhật deadline). | Kanban board tương tác mượt mà, luồng duyệt gia hạn deadline hoàn chỉnh. |
| **Sprint 3: Roadmap, Milestones & Project Documents** | • Quản lý lộ trình phát triển tổng thể của dự án (Roadmap).<br>• Quản lý các cột mốc cụ thể trong từng giai đoạn (Milestones).<br>• **Quản lý tài liệu dự án (Project Files & Upload)**:<br>  - Upload file tài liệu đính kèm vào dự án (`multipart/form-data`, Multer, lưu ổ đĩa cục bộ `uploads/projects/`, giới hạn 20MB, lọc định dạng an toàn: PDF, DOCX, XLSX, PNG, ZIP...).<br>  - Quản lý danh sách file tài liệu theo dự án (`project_files`), tra cứu metadata (tên file gốc, dung lượng, người tải lên, ngày tải).<br>  - Tải file về máy tính (download binary stream với đúng tên gốc).<br>  - Xóa tài liệu khỏi hệ thống và tự động dọn dẹp file vật lý trên đĩa (phân quyền: người upload, PM phụ trách, Admin).<br>  - Tự động ghi vết vào `ActivityLog` khi có thao tác tải lên hoặc xóa file. | • Màn hình hiển thị tiến độ dự án theo Roadmap/Timeline và Milestone cards.<br>• Tab "Tài liệu" trong Chi tiết dự án (`/projects/:id`) với Antd `Upload.Dragger` kéo thả mượt mà, bảng danh sách tài liệu, tính năng tải về và xóa an toàn. |
| **Sprint 4: Realtime Notifications & Activity Logs** | • **Socket.IO Gateway**: Phát event realtime khi đổi trạng thái task, giao việc, duyệt deadline.<br>• Phân định rõ 2 domain: `Notification` (thông báo cá nhân realtime) và `ActivityLog` (audit trail ghi vết lịch sử). | Chuông thông báo realtime không cần reload trang; trang nhật ký hoạt động. |
| **Sprint 5: Dashboard, Reports & i18n** | • Dashboard riêng cho 3 role: Admin (thống kê toàn hệ thống), PM (tiến độ dự án, deadline sắp tới), Member (task cá nhân).<br>• Báo cáo tổng hợp số liệu.<br>• Hoàn thiện song ngữ `i18n` (Tiếng Việt & Tiếng Anh). | 3 giao diện Dashboard trực quan; chuyển đổi ngôn ngữ mượt mà. |

---

### Giai Đoạn 3: Đảm Bảo Chất Lượng & Triển Khai

| Bước | Nội dung công việc | Sản phẩm đầu ra (Deliverables) |
| :--- | :--- | :--- |
| **12. Testing & Sửa lỗi** | Viết Unit Test cho các Service trọng yếu; thực hiện Test Case kiểm thử chức năng; fix toàn bộ lỗi phát sinh. | Bộ test script & Bảng tổng kết kết quả kiểm thử trong `test/`. |
| **13. Deployment** | Triển khai CSDL MySQL và Backend NestJS lên VPS/Cloud; triển khai Frontend lên Vercel/Netlify; cấu hình HTTPS và domain. | Hệ thống chạy thực tế trên Internet (Live URL). |

---

### Giai Đoạn 4: Hoàn Thiện Báo Cáo & Bảo Vệ

| Bước | Nội dung công việc | Sản phẩm đầu ra (Deliverables) |
| :--- | :--- | :--- |
| **14. Hoàn thiện quyển báo cáo** | Viết và hoàn thiện các chương theo quy chuẩn luận văn tốt nghiệp (Mở đầu, Cơ sở lý thuyết, Phân tích thiết kế, Thực nghiệm, Kết luận). *(Khuyến nghị: Chụp ảnh màn hình và lưu tư liệu kỹ thuật cuốn chiếu sau mỗi sprint)*. | Quyển báo cáo đồ án tốt nghiệp bản PDF/In ấn hoàn chỉnh. |
| **15. Chuẩn bị Slide & Bảo vệ** | Thiết kế slide thuyết trình ngắn gọn, chuẩn bị kịch bản demo tính năng theo luồng người dùng (Admin $\rightarrow$ PM $\rightarrow$ Member) và luyện tập trả lời câu hỏi phản biện. | Slide thuyết trình (.pptx) & Kịch bản demo sẵn sàng. |

---

## 3. Nguyên Tắc Quản Trị Tiến Độ Cho Một Người Làm

1. **Cuốn chiếu tài liệu**: Sau khi hoàn thành mỗi Sprint, chụp ngay ảnh màn hình và lưu cấu trúc API vào tài liệu. Không dồn toàn bộ việc viết báo cáo vào tuần cuối cùng.
2. **Ưu tiên luồng nghiệp vụ chạy được**: Một tính năng chạy ổn định từ backend đến frontend có giá trị hơn 5 tính năng chỉ code dở dang ở backend.
3. **Tuân thủ quy chuẩn chất lượng**: Luôn chạy `npx tsc --noEmit` và `npm run lint` trước khi kết thúc một sprint để tránh tích tụ lỗi kỹ thuật về sau.
