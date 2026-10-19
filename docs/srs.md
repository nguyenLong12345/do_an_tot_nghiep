# ĐẶC TẢ YÊU CẦU PHẦN MỀM (SOFTWARE REQUIREMENTS SPECIFICATION - SRS)

## Đề tài: Xây dựng hệ thống quản lý công việc và dự án cho doanh nghiệp
* **Loại hình**: Đồ án tốt nghiệp Đại học (1 người phát triển)
* **Phiên bản tài liệu**: 1.0
* **Ngày lập**: 2026-10-05

---

## 1. GIỚI THIỆU TỔNG QUAN (INTRODUCTION)

### 1.1 Mục Đích Tài Liệu
Tài liệu Đặc tả Yêu cầu Phần mềm (SRS) này mô tả chi tiết và toàn diện các yêu cầu chức năng, yêu cầu phi chức năng, quy tắc nghiệp vụ, ma trận phân quyền, tác nhân hệ thống và các kịch bản Use Case cho **Hệ thống Quản lý Công việc và Dự án Doanh nghiệp**. Tài liệu là kim chỉ nam cho quá trình thiết kế cơ sở dữ liệu, phát triển mã nguồn (Backend & Frontend), kiểm thử và nghiệm thu đồ án tốt nghiệp.

### 1.2 Phạm Vi Đề Tài (Project Scope)
Hệ thống là một ứng dụng web (Web Application) phục vụ quản lý quy trình công việc nội bộ trong doanh nghiệp vừa và nhỏ, bao gồm:
1. **Quản trị người dùng & Phân quyền**: Đăng nhập JWT, cấp phát tài khoản bởi Admin, quên mật khẩu qua Email với token bảo mật có hạn 15 phút.
2. **Quản lý dự án (Projects)**: Khởi tạo, theo dõi tiến độ, phân công Project Manager và thêm/bớt thành viên tham gia (`ProjectMember`).
3. **Quản lý công việc (Tasks) & Bảng Kanban**: Tạo việc, gán người thực thi, thời hạn (Deadline), độ ưu tiên (Priority), quản lý trực quan kéo thả trạng thái (`TODO`, `IN_PROGRESS`, `DONE`).
4. **Quản lý lộ trình & Cột mốc (Roadmaps & Milestones)**: Theo dõi tiến độ dài hạn của dự án và các mốc bàn giao then chốt.
5. **Trao đổi & Bình luận (Task Comments)**: Trao đổi thông tin trực tiếp trong ngữ cảnh công việc.
6. **Quy trình duyệt gia hạn hạn chót (Deadline Extension Request)**: Thành viên gửi đề xuất gia hạn kèm lý do $\rightarrow$ PM xem xét phê duyệt hoặc từ chối $\rightarrow$ Hệ thống tự động cập nhật hạn công việc khi được duyệt.
7. **Thông báo Realtime & Nhật ký hoạt động (Realtime Notifications & Activity Logs)**: Phân tách rạch ròi 2 domain:
   - `Notification`: Thông báo cá nhân hóa gửi tới người nhận qua Socket.IO (không cần F5 trang).
   - `ActivityLog`: Audit trail ghi lại lịch sử thao tác của hệ thống phục vụ tra soát.
8. **Dashboard & Báo cáo tổng hợp (Reports)**: Bảng điều khiển riêng biệt theo vai trò (Admin, PM, Member) và đa ngôn ngữ (i18n Tiếng Việt & Tiếng Anh).
9. **Quản lý tài liệu dự án (Project Documents & Files)**: Kho lưu trữ tài liệu tập trung (SRS, Spec, báo cáo, hợp đồng, hình ảnh, file nén mã nguồn) gắn liền với dự án, hỗ trợ upload tối đa 20MB, phân quyền tải về và xóa an toàn.

### 1.3 Đối Tượng Tác Nhân (Actors)
Hệ thống xác định 3 tác nhân người dùng chính với ranh giới phân quyền rõ rệt (Role-Based Access Control - RBAC):

| Tác nhân (Role) | Mô tả vai trò & Trách nhiệm |
| :--- | :--- |
| **Admin (Quản trị viên hệ thống)** | Người có quyền hạn cao nhất trong hệ thống: Quản lý toàn bộ tài khoản người dùng (tạo tài khoản PM/Member, kích hoạt/khóa tài khoản); xem toàn bộ dự án, công việc và báo cáo tổng thể doanh nghiệp. |
| **Project Manager (PM - Quản lý dự án)** | Quản lý dự án mà mình được chỉ định: Khởi tạo/cập nhật dự án, phân công thành viên vào dự án, tạo và giao việc (tasks), quản lý roadmap/milestone, phê duyệt hoặc từ chối các yêu cầu gia hạn deadline, theo dõi tiến độ công việc. |
| **Member (Nhân viên / Thành viên dự án)** | Người trực tiếp thực thi công việc: Xem danh sách dự án được tham gia, xem và cập nhật trạng thái các task được giao (`TODO` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `DONE`), bình luận trao đổi, gửi yêu cầu xin gia hạn deadline khi gặp trở ngại, nhận thông báo công việc realtime. |

---

## 2. KIẾN TRÚC & CÔNG NGHỆ ÁP DỤNG

* **Frontend**: ReactJS 19, TypeScript, Ant Design (antd) làm UI Component Library cốt lõi, Axios (HTTP Client với Interceptor), React Router v7, Socket.IO Client, i18next (Đa ngôn ngữ).
* **Backend**: NestJS v11 (Layered Architecture kết hợp Module-based Architecture), TypeORM, MySQL 8.x, JWT Authentication (Passport JWT), Socket.IO Gateway, Swagger / OpenAPI, Nodemailer.
* **Giao thức tương tác**:
  - **RESTful API**: Dùng cho 100% các thao tác CRUD dữ liệu chuẩn mực.
  - **WebSocket (Socket.IO)**: Dùng riêng cho các sự kiện thông báo tức thời (Event-driven notification).

---

## 3. MA TRẬN PHÂN QUYỀN (RBAC MATRIX)

Ký hiệu:
* **C**: Create (Tạo mới)
* **R**: Read (Xem danh sách / Chi tiết)
* **U**: Update (Chỉnh sửa)
* **D**: Delete (Xóa)
* **O**: Own only (Chỉ tài nguyên thuộc quyền sở hữu / được phân công)
* **-**: Không có quyền

| Phân hệ / Nghiệp vụ | Chức năng chi tiết | Admin | Project Manager (PM) | Member |
| :--- | :--- | :---: | :---: | :---: |
| **Quản trị Tài khoản** | Đăng nhập / Đổi mật khẩu cá nhân | C, R, U | C, R, U | C, R, U |
| | Quên mật khẩu qua email | C, U | C, U | C, U |
| | Tạo tài khoản mới (PM, Member) | C | - | - |
| | Xem danh sách & Chi tiết người dùng | R (Tất cả) | R (Thành viên cùng dự án) | R (Xem profile cơ bản) |
| | Khóa / Mở khóa tài khoản | U | - | - |
| **Quản lý Dự án** | Tạo mới dự án | C | C | - |
| | Xem danh sách dự án | R (Tất cả) | R (Dự án phụ trách/tham gia) | R (Dự án được tham gia) |
| | Cập nhật thông tin dự án | U (Tất cả) | U (Dự án phụ trách) | - |
| | Xóa dự án | D | - | - |
| | Thêm / Bớt thành viên vào dự án | C, D | C, D (Dự án phụ trách) | - |
| **Quản lý Công việc (Task)** | Tạo task mới trong dự án | C | C (Dự án phụ trách) | - |
| | Xem danh sách & Chi tiết task | R (Tất cả) | R (Dự án phụ trách) | R (Dự án tham gia) |
| | Phân công (Assign / Reassign) task | U | U (Dự án phụ trách) | - |
| | Cập nhật thông tin task (Tên, Hạn chót, Ưu tiên) | U | U (Dự án phụ trách) | - |
| | Cập nhật trạng thái task (`TODO`, `IN_PROGRESS`, `DONE` trên Kanban) | U | U | U (Chỉ task được giao) |
| | Xóa task | D | D (Dự án phụ trách) | - |
| **Bình luận (Comments)** | Gửi bình luận trong Task | C | C | C (Task trong dự án tham gia) |
| | Sửa / Xóa bình luận | U, D | U, D (Chỉ bình luận của mình) | U, D (Chỉ bình luận của mình) |
| **Lộ trình & Cột mốc** | Tạo, sửa, xóa Roadmap & Milestone | C, R, U, D | C, R, U, D (Dự án phụ trách) | R (Xem trong dự án tham gia) |
| **Gia hạn Deadline** | Gửi yêu cầu gia hạn kèm lý do | - | - | C (Chỉ task được giao) |
| | Duyệt / Từ chối yêu cầu gia hạn | U | U (Dự án phụ trách) | - |
| | Xem danh sách yêu cầu gia hạn | R | R (Dự án phụ trách) | R (Yêu cầu do mình gửi) |
| **Tài liệu Dự án (Files)** | Tải lên tài liệu (Upload) | C | C (Dự án phụ trách) | C (Dự án tham gia) |
| | Xem & Tải về (Download) | R (Tất cả) | R (Dự án phụ trách) | R (Dự án tham gia) |
| | Xóa tài liệu (Delete) | D | D (Dự án phụ trách) | D (Chỉ file do mình tải lên) |
| **Thông báo (Notification)** | Nhận thông báo realtime qua Socket | R, U | R, U | R, U |
| | Đánh dấu đã đọc / Đọc tất cả | U | U | U |
| **Nhật ký (Activity Log)** | Xem nhật ký hoạt động hệ thống | R (Toàn hệ thống) | R (Trong phạm vi dự án) | - |
| **Dashboard & Báo cáo** | Xem bảng điều khiển & Thống kê | Dashboard Admin | Dashboard PM | Dashboard Member |

---

## 4. SƠ ĐỒ USE CASE HỆ THỐNG (USE CASE DIAGRAMS)

### 4.1 Sơ Đồ Use Case Tổng Quát (Mermaid)

```mermaid
graph TD
    User([Người dùng hệ thống])
    Admin([Admin])
    PM([Project Manager])
    Member([Member])

    User <|-- Admin
    User <|-- PM
    User <|-- Member

    subgraph Auth & Profile
        UC_Login(UC01: Đăng nhập hệ thống)
        UC_Forgot(UC02: Quên mật khẩu)
        UC_Profile(UC03: Quản lý hồ sơ cá nhân)
    end

    subgraph User Management
        UC_ManageUser(UC04: Quản lý tài khoản người dùng)
    end

    subgraph Project Management
        UC_CreateProject(UC05: Khởi tạo dự án)
        UC_AssignMember(UC06: Phân bổ thành viên dự án)
        UC_ViewProject(UC07: Xem tiến độ & chi tiết dự án)
    end

    subgraph Task & Kanban
        UC_CreateTask(UC08: Tạo & giao công việc)
        UC_Kanban(UC09: Kéo thả trạng thái trên Kanban)
        UC_Comment(UC10: Bình luận trao đổi công việc)
    end

    subgraph Planning & Extension
        UC_Roadmap(UC11: Quản lý Roadmap & Milestones)
        UC_ReqExtension(UC12: Gửi yêu cầu gia hạn deadline)
        UC_ApproveExtension(UC13: Duyệt yêu cầu gia hạn deadline)
    end

    subgraph Realtime & Dashboard
        UC_Notif(UC14: Nhận thông báo Realtime)
        UC_Audit(UC15: Xem nhật ký hoạt động Activity Log)
        UC_Dash(UC16: Xem Dashboard theo vai trò)
    end

    User --> UC_Login
    User --> UC_Forgot
    User --> UC_Profile
    User --> UC_Notif
    User --> UC_Comment
    User --> UC_Dash

    Admin --> UC_ManageUser
    Admin --> UC_Audit

    PM --> UC_CreateProject
    PM --> UC_AssignMember
    PM --> UC_CreateTask
    PM --> UC_Roadmap
    PM --> UC_ApproveExtension

    Member --> UC_ViewProject
    Member --> UC_Kanban
    Member --> UC_ReqExtension
```

---

## 5. ĐẶC TẢ CHI TIẾT TỪNG USE CASE (DETAILED USE CASES)

### UC01: Đăng Nhập Hệ Thống
* **Tác nhân**: Tất cả người dùng (Admin, PM, Member).
* **Điều kiện tiên quyết**: Tài khoản đã được tạo và ở trạng thái `ACTIVE`.
* **Luồng sự kiện chính**:
  1. Người dùng truy cập trang Login (`/login`), nhập Email và Password.
  2. Frontend gửi request `POST /api/v1/auth/login`.
  3. Backend kiểm tra tài khoản tồn tại, kiểm tra trạng thái hoạt động và xác thực mật khẩu bằng `bcrypt`.
  4. Backend tạo Access Token (JWT) chứa payload (`id`, `email`, `role`) có thời hạn xác thực (1 ngày).
  5. Backend trả về token và thông tin người dùng.
  6. Frontend lưu token vào localStorage/state, cấu hình header `Authorization: Bearer <token>` cho các request kế tiếp, điều hướng người dùng tới Dashboard tương ứng với vai trò.
* **Luồng ngoại lệ**:
  - Email không tồn tại hoặc mật khẩu sai $\rightarrow$ Trả mã lỗi 401: *"Email hoặc mật khẩu không chính xác"*.
  - Tài khoản bị vô hiệu hóa (`status: INACTIVE`) $\rightarrow$ Trả mã lỗi 403: *"Tài khoản đã bị tạm khóa, vui lòng liên hệ Admin"*.

### UC02: Quên Mật Khẩu (Forgot & Reset Password)
* **Tác nhân**: Tất cả người dùng.
* **Điều kiện tiên quyết**: Người dùng nhớ đúng email đã đăng ký.
* **Luồng sự kiện chính**:
  1. Người dùng chọn "Quên mật khẩu", nhập Email vào form.
  2. Frontend gửi `POST /api/v1/auth/forgot-password`.
  3. Backend kiểm tra email, tạo chuỗi `resetPasswordToken` ngẫu nhiên và `resetPasswordExpires` (thời hạn 15 phút), lưu vào CSDL.
  4. Backend dùng `Nodemailer` gửi email chứa link đặt lại mật khẩu: `${CLIENT_URL}/reset-password?token=${token}`.
  5. Người dùng click vào link trong email, giao diện mở form nhập mật khẩu mới và xác nhận mật khẩu.
  6. Frontend gửi `POST /api/v1/auth/reset-password` kèm token và mật khẩu mới.
  7. Backend kiểm tra token hợp lệ và còn hạn $\rightarrow$ hash mật khẩu mới, xóa token và lưu lại.
* **Luồng ngoại lệ**:
  - Email không tồn tại $\rightarrow$ Backend vẫn phản hồi thông báo an toàn: *"Nếu email tồn tại, link hướng dẫn đã được gửi đi"*.
  - Token hết hạn (> 15 phút) hoặc đã qua sử dụng $\rightarrow$ Báo lỗi 400: *"Mã xác thực đã hết hạn hoặc không hợp lệ"*.

### UC03: Quản Lý Tài Khoản Người Dùng (Admin User Management)
* **Tác nhân**: Admin.
* **Mô tả**: Admin khởi tạo tài khoản ban đầu cho PM và Member trong nội bộ công ty.
* **Luồng sự kiện chính**:
  1. Admin mở trang Quản lý người dùng (`/users`), xem danh sách phân trang, tìm kiếm theo tên/email, lọc theo role hoặc trạng thái.
  2. Admin bấm "Thêm tài khoản", nhập Họ tên, Email, Số điện thoại, Vai trò (`PM` hoặc `MEMBER`), mật khẩu khởi tạo.
  3. Frontend validate form với Zod/Antd $\rightarrow$ gọi `POST /api/v1/users`.
  4. Backend mã hóa mật khẩu, kiểm tra trùng lặp email và lưu bản ghi mới.
  5. Admin có thể bấm chuyển đổi trạng thái (Toggle Switch) để Khóa/Kích hoạt tài khoản (`PATCH /api/v1/users/:id/status`).

### UC04: Quản Lý Dự Án (Project CRUD)
* **Tác nhân**: Admin, Project Manager.
* **Mô tả**: Tạo mới dự án, thiết lập thời gian bắt đầu, hạn hoàn thành và gán người quản lý.
* **Luồng sự kiện chính**:
  1. PM/Admin bấm "Tạo dự án mới", nhập Tên dự án, Mã dự án (Code), Mô tả, Ngày bắt đầu, Ngày kết thúc dự kiến, chọn PM phụ trách (nếu là Admin tạo).
  2. Backend lưu thông tin dự án vào bảng `projects`, đồng thời tạo bản ghi đầu tiên trong `project_members` gán PM phụ trách.
  3. Hệ thống ghi một bản ghi vào `activity_logs`.

### UC05: Phân Bổ Thành Viên Dự Án (Project Members)
* **Tác nhân**: PM (của dự án đó), Admin.
* **Luồng sự kiện chính**:
  1. PM mở tab "Thành viên" trong trang Chi tiết dự án (`/projects/:id`).
  2. Bấm "Thêm thành viên", chọn từ danh sách nhân sự chưa tham gia dự án.
  3. Backend kiểm tra quyền (chỉ PM của dự án hoặc Admin mới được thêm) $\rightarrow$ lưu vào bảng `project_members`.
  4. Socket.IO phát event `NOTIFICATION_RECEIVED` đến thành viên được thêm: *"Bạn đã được thêm vào dự án [Tên dự án]"*.
  5. PM có thể xóa thành viên khỏi dự án (trừ chính PM phụ trách).

### UC06: Quản Lý Công Việc & Bảng Kanban (Tasks & Kanban Board)
* **Tác nhân**: Admin, PM, Member.
* **Mô tả**: Quản lý vòng đời công việc theo phương pháp trực quan Kanban với 3 cột: `TODO`, `IN_PROGRESS`, `DONE`.
* **Luồng sự kiện chính**:
  1. PM tạo task mới: Tiêu đề, Mô tả chi tiết, Độ ưu tiên (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), Người thực hiện (`assignee_id`), Hạn chót (`due_date`), Cột mốc (`milestone_id` nếu có).
  2. Backend lưu task, tạo `Notification` và gửi realtime Socket.IO đến người được giao.
  3. Trên giao diện Kanban Board:
     - Member hoặc PM kéo thả thẻ task từ cột `TODO` sang `IN_PROGRESS` hoặc `DONE`.
     - Frontend gọi `PATCH /api/v1/tasks/:id/status` với status mới.
     - Backend cập nhật status trong CSDL, ghi nhận `completed_at` (nếu chuyển sang `DONE`), ghi log `activity_logs`.
     - Socket.IO phát event `TASK_STATUS_CHANGED` đến các thành viên đang mở dự án để đồng bộ bảng Kanban tức thời.

### UC07: Quy Trình Xin Gia Hạn Hạn Chót (Deadline Extension Request)
* **Tác nhân**: Member (người gửi), PM (người duyệt).
* **Mục tiêu**: Đảm bảo mọi sự chậm trễ deadline đều được ghi nhận có lý do và được quản lý chấp thuận, không tự ý sửa ngày.
* **Luồng sự kiện chính**:
  1. Member mở chi tiết task được giao cho mình, bấm nút "Xin gia hạn deadline".
  2. Form yêu cầu hiển thị hạn chót hiện tại, yêu cầu nhập: Ngày đề xuất mới (`proposed_due_date`) và Lý do xin gia hạn (`reason`).
  3. Member bấm Xác nhận $\rightarrow$ Frontend gọi `POST /api/v1/tasks/:id/deadline-extensions`.
  4. Backend kiểm tra: Task phải đang thuộc sở hữu của Member đó, ngày đề xuất phải lớn hơn ngày hiện tại $\rightarrow$ Tạo bản ghi trong `deadline_extensions` với trạng thái `PENDING`.
  5. Backend lưu `Notification` và bắn Socket event tới PM phụ trách dự án: *"Member [Tên] đã gửi yêu cầu gia hạn deadline cho task [Tên task]"*.
  6. PM truy cập trang quản lý yêu cầu hoặc click từ thông báo, xem chi tiết lý do và đưa ra quyết định:
     - **Nếu Duyệt (APPROVE)**: Cập nhật bản ghi gia hạn sang `APPROVED`, cập nhật cột `due_date` của bảng `tasks` sang ngày mới đề xuất. Bắn thông báo realtime tới Member: *"Yêu cầu gia hạn của bạn đã được chấp thuận"*.
     - **Nếu Từ chối (REJECT)**: Cập nhật bản ghi gia hạn sang `REJECTED`, lưu lý do phản hồi của PM (`note`). Giữ nguyên hạn chót cũ. Bắn thông báo realtime tới Member: *"Yêu cầu gia hạn của bạn đã bị từ chối"*.

### UC08: Lộ Trình & Cột Mốc (Roadmaps & Milestones)
* **Tác nhân**: PM, Admin.
* **Mô tả**: Giúp doanh nghiệp định hình các giai đoạn phát triển lớn của dự án và gắn kết các công việc vào từng cột mốc đo lường.
* **Luồng sự kiện chính**:
  1. PM tạo Roadmap (Giai đoạn): Tên giai đoạn, Thời gian bắt đầu - kết thúc, Thứ tự sắp xếp (`order_index`).
  2. Trong từng Roadmap, PM tạo các Milestone (Cột mốc): Tiêu đề mốc (Ví dụ: "Hoàn thành UAT Sprint 1"), Hạn chót bàn giao.
  3. Khi tạo Task, PM có thể liên kết Task vào Milestone tương ứng để đo lường tỷ lệ hoàn thành cột mốc (% số task DONE).

### UC09: Thông Báo Realtime & Nhật Ký Hoạt Động (Notifications vs Activity Logs)
* **Nguyên tắc cốt lõi**:
  - `Notification` (Thông báo cá nhân): Hướng tới đối tượng cụ thể (User-targeted). Khi có sự kiện (giao task, nhắc deadline, duyệt gia hạn, comment mới), hệ thống tạo bản ghi và push qua Socket.IO room cá nhân của user. Icon chuông trên Header hiển thị Badge số lượng chưa đọc.
  - `ActivityLog` (Nhật ký kiểm toán): Hướng tới dự án và hệ thống (Audit trail). Ghi lại toàn bộ hành vi quan trọng (Ai đã làm gì, vào thời điểm nào, trên đối tượng nào). Phục vụ tính minh bạch của ban quản lý.

### UC10: Dashboard Đa Vai Trò (Role-based Dashboard)
* **Admin Dashboard**:
  - Thống kê toàn diện: Tổng số nhân sự (phân bố theo role), tổng số dự án (đang chạy, hoàn thành, trễ hạn), tổng số task trong hệ thống.
  - Biểu đồ tỷ lệ trạng thái công việc toàn công ty.
* **PM Dashboard**:
  - Danh sách dự án đang trực tiếp điều hành.
  - Thống kê tỷ lệ hoàn thành công việc theo từng dự án.
  - Danh sách các công việc sắp đến hạn hoặc quá hạn cần đôn đốc.
  - Hộp thư các yêu cầu gia hạn deadline đang chờ duyệt (`PENDING`).
* **Member Dashboard**:
  - Danh sách công việc cá nhân được giao chia theo 3 nhóm: `TODO`, `IN_PROGRESS`, `DONE`.
  - Cảnh báo trực quan các việc sắp đến hạn trong vòng 48 giờ.
  - Danh sách các dự án mình đang là thành viên.

### UC11: Quản Lý Tài Liệu Dự Án (Project Documents Management)
* **Tác nhân**: Admin, PM/Lead, Member.
* **Mô tả**: Tải lên, tra cứu, tải về và xóa tài liệu gắn liền với dự án.
* **Luồng sự kiện chính**:
  1. Người dùng mở tab "Tài liệu" trong trang Chi tiết dự án (`/projects/:id`).
  2. Frontend hiển thị danh sách các file tài liệu đã upload kèm icon loại file, dung lượng, người tải lên và thời gian.
  3. **Tải lên (Upload)**:
     - Người dùng kéo thả file hoặc click chọn file vào Antd `Upload.Dragger`.
     - Frontend kiểm tra kích thước ($\le 20\text{MB}$) và định dạng cho phép (PDF, DOCX, XLSX, Ảnh, ZIP).
     - Frontend gọi `POST /api/v1/projects/:id/files` (dạng `multipart/form-data`).
     - Backend lưu file vào ổ đĩa (`uploads/projects/`), tạo bản ghi trong `project_files`, ghi lịch sử vào `activity_logs`.
     - Danh sách file trên giao diện được cập nhật tức thì.
  4. **Tải về (Download)**:
     - Người dùng click nút "Tải về" tại một dòng tài liệu.
     - Backend stream dữ liệu file nhị phân kèm header `Content-Disposition: attachment; filename="<ten_goc>"`.
  5. **Xóa tài liệu (Delete)**:
     - PM/Lead của dự án hoặc người upload file bấm icon "Xóa".
     - Hộp thoại Popconfirm xác nhận $\rightarrow$ gọi `DELETE /api/v1/projects/:id/files/:fileId`.
     - Backend xóa bản ghi CSDL và dọn dẹp file vật lý trên ổ đĩa.

---

## 6. YÊU CẦU PHI CHỨC NĂNG (NON-FUNCTIONAL REQUIREMENTS)

### 6.1 Yêu Cầu Về Bảo Mật (Security)
1. **Xác thực & Ủy quyền (Authentication & Authorization)**:
   - Dùng JSON Web Token (JWT) theo chuẩn RFC 7519, chữ ký bí mật lưu an toàn trong biến môi trường `JWT_SECRET`.
   - Mọi API (ngoại trừ các endpoint public như `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`) đều phải được bảo vệ bởi `JwtAuthGuard`.
   - Kiểm tra vai trò chặt chẽ bằng `RolesGuard` kết hợp decorator `@Roles(...)`.
   - **Resource Ownership Guard**: Ngăn chặn hoàn toàn lỗi IDOR (Insecure Direct Object References). Một member không thể sửa task của người khác nếu không có thẩm quyền.
2. **Mã hóa mật khẩu**: Sử dụng thuật toán `bcryptjs` với salt rounds $\ge 10$, tuyệt đối không lưu hoặc trả về mật khẩu thô trong bất kỳ hoàn cảnh nào.
3. **Chống tấn công XSS & SQL Injection**:
   - Sử dụng TypeORM Parameterized Queries chống SQL Injection 100%.
   - Kích hoạt Global `ValidationPipe` với cờ `whitelist: true, forbidNonWhitelisted: true` để lọc bỏ mọi trường dữ liệu lạ từ payload request.
   - Frontend hiển thị dữ liệu qua cơ chế escaping tự động của React JSX.
4. **Bảo mật CORS**: Cấu hình ranh giới nguồn gốc (Origins) rõ ràng giữa Backend và Frontend, không mở `*` vô điều kiện trong môi trường chạy thật.

### 6.2 Yêu Cầu Về Hiệu Năng & Độ Tin Cậy (Performance & Reliability)
1. **Thời gian phản hồi (Response Time)**:
   - Các API truy vấn danh sách thông thường có thời gian phản hồi $< 300\text{ms}$.
   - Phân trang chuẩn (`page`, `limit`) cho mọi danh sách lớn (Users, Tasks, Activity Logs) để tránh nghẽn bộ nhớ.
2. **Realtime Socket.IO**:
   - Tự động kết nối lại khi mất mạng (auto-reconnection).
   - Quản lý kết nối theo Room (Mỗi user là một private room `user_<id>`, mỗi project là room `project_<id>`) nhằm tránh broadcast thừa thãi gây quá tải mạng.
3. **Toàn vẹn dữ liệu (Data Integrity)**:
   - Ràng buộc khóa ngoại Foreign Keys và quy tắc `CASCADE / RESTRICT` chặt chẽ trong MySQL.
   - Sử dụng Database Transaction (`dataSource.transaction`) cho các nghiệp vụ cập nhật nhiều bảng cùng lúc (ví dụ duyệt gia hạn deadline).

### 6.3 Yêu Cầu Về Giao Diện & Trải Nghiệm (UI/UX)
1. **Tính thẩm mỹ & Chuyên nghiệp**:
   - Sử dụng Ant Design v5 với bộ màu hiện đại, tương phản sắc nét, bố cục rõ ràng phù hợp phần mềm quản trị doanh nghiệp.
   - Tối ưu trải nghiệm thao tác kéo thả trên Kanban Board (mượt mà, có feedback thị giác khi thả card).
2. **Phản hồi người dùng (User Feedback)**:
   - Hiển thị loading skeleton / spinner khi đang tải dữ liệu.
   - Thông báo thao tác thành công hoặc cảnh báo lỗi rõ ràng bằng `message` hoặc `notification` của Ant Design.
3. **Hỗ trợ đa ngôn ngữ (Internationalization - i18n)**:
   - Cho phép người dùng chuyển đổi tức thì giữa Tiếng Việt và Tiếng Anh mà không cần tải lại toàn bộ trang.

---

## 7. QUY CHUẨN MÃ NGUỒN VÀ KIỂM THỬ (CODE QUALITY & TESTING)

1. **Tuân thủ Coding Convention**:
   - Tên file & thư mục: 100% `kebab-case`.
   - Ngôn ngữ: 100% `TypeScript` strict mode, tuyệt đối không dùng kiểu `any` tùy tiện.
   - Không chứa import thừa (`unused-imports`), không dùng Magic Number.
2. **Kiểm soát chất lượng tự động**:
   - Sử dụng Husky pre-commit hook chạy tự động `tsc --noEmit` và `eslint` trước mỗi commit.
3. **Phù hợp với phạm vi đồ án tốt nghiệp một người**:
   - Kiến trúc module rõ ràng, tính năng hoạt động thực chất từ Backend đến Frontend, nói không với dữ liệu mock giả lập.
