# Project Context --- Hệ thống quản lý công việc và dự án cho doanh nghiệp

## 1. Tổng quan dự án

### Tên đề tài

**Xây dựng hệ thống quản lý công việc và dự án cho doanh nghiệp**

### Mục tiêu

Xây dựng một web application hỗ trợ doanh nghiệp quản lý dự án, công
việc, thành viên, tiến độ, roadmap/milestone, tài liệu đính kèm, bình luận,
yêu cầu gia hạn deadline và thông báo realtime.

Hệ thống phục vụ 3 vai trò chính:

-   **Admin**
-   **Project Manager (PM)**
-   **Member**

Đây là đồ án tốt nghiệp do **một người phát triển**, vì vậy ưu tiên: -
Kiến trúc rõ ràng, dễ hiểu. - Phạm vi vừa sức. - Code có thể mở rộng
nhưng không over-engineering. - Chức năng phải hoạt động thực tế, không
tạo abstraction không cần thiết. - Có tài liệu và cấu trúc source rõ
ràng để phục vụ báo cáo tốt nghiệp.

------------------------------------------------------------------------

# 2. Công nghệ đã chốt

## Frontend

-   ReactJS
-   TypeScript
-   Ant Design (antd)
-   Axios
-   React Router
-   Socket.IO Client
-   i18n
-   ESLint

## Backend

-   NestJS
-   TypeScript
-   TypeORM
-   MySQL
-   JWT Authentication
-   Socket.IO
-   Swagger / OpenAPI
-   Nodemailer cho chức năng quên mật khẩu

## Kiến trúc

Sử dụng:

> **Layered Architecture kết hợp Module-based Architecture của NestJS**

Không triển khai Clean Architecture đầy đủ nếu không thực sự cần thiết.

Mô hình backend tổng quát:

``` text
Controller
    ↓
Service
    ↓
Repository / TypeORM
    ↓
MySQL
```

Frontend:

``` text
Pages / Components
        ↓
Hooks / State
        ↓
Services / Axios
        ↓
REST API
```

------------------------------------------------------------------------

# 3. Nguyên tắc phát triển

AI Agent phải tuân thủ các nguyên tắc sau:

1.  Sử dụng **TypeScript**, không chuyển sang JavaScript.
2.  Không tự ý đổi stack công nghệ đã chốt.
3.  Không tự ý chuyển sang Next.js, Express.js, Prisma, Sequelize hoặc
    MongoDB.
4.  Ưu tiên code đơn giản, dễ đọc và phù hợp đồ án một người.
5.  Không over-engineering.
6.  Không tạo abstraction chỉ để "cho đẹp".
7.  Không duplicate business logic.
8.  Tách rõ frontend và backend.
9.  Backend phải kiểm tra authorization theo role và quyền truy cập tài
    nguyên.
10. API phải được thiết kế nhất quán và có Swagger.
11. Các sự kiện cần cập nhật tức thời phải sử dụng Socket.IO.
12. Notification và Activity Log là hai khái niệm khác nhau, không được
    gộp thành một chức năng.
13. Không hard-code secret, password database hoặc JWT secret.
14. Sử dụng environment variables cho cấu hình.
15. Code phải dễ test và dễ bảo trì.
16. Khi thêm thư viện mới phải cân nhắc xem có thực sự cần thiết hay
    không.
17. Không thay đổi cấu trúc source tổng thể nếu chưa có lý do kỹ thuật
    rõ ràng.

------------------------------------------------------------------------

# 4. Vai trò và quyền hạn

## 4.1 Admin

Admin có quyền cao nhất trong hệ thống.

Admin có thể:

-   Đăng nhập.
-   Quản lý tài khoản người dùng.
-   Tạo tài khoản PM.
-   Tạo tài khoản Member.
-   Chỉnh sửa thông tin người dùng.
-   Xem danh sách người dùng.
-   Xem chi tiết người dùng.
-   Vô hiệu hóa tài khoản không còn hoạt động.
-   Xem danh sách dự án.
-   Xem chi tiết dự án.
-   Thực hiện các chức năng quản lý dự án và công việc.
-   Comment.
-   Nhận notification realtime.
-   Xem các thông tin/report cần thiết của hệ thống.

> Admin được phép thao tác toàn bộ chức năng trong phạm vi hệ thống.

------------------------------------------------------------------------

## 4.2 Project Manager (PM)

PM có quyền quản lý dự án được giao/phụ trách.

PM có thể:

-   Tạo project.
-   Chỉnh sửa project.
-   Xem project.
-   Thêm thành viên vào project.
-   Xóa thành viên khỏi project.
-   Tạo task.
-   Chỉnh sửa task.
-   Xóa task.
-   Assign task cho member.
-   Thay đổi người được assign task.
-   Theo dõi trạng thái task.
-   Theo dõi tiến độ member.
-   Tạo roadmap.
-   Quản lý milestone.
-   Quản lý tài liệu dự án (upload, tải về, xóa tài liệu).
-   Nhận notification realtime khi có thay đổi liên quan đến
    project/deadline.
-   Nhận và xử lý yêu cầu gia hạn deadline.
-   Comment.

------------------------------------------------------------------------

## 4.3 Member

Member có thể:

-   Đăng nhập.
-   Xem project được tham gia.
-   Xem task được giao.
-   Xem roadmap.
-   Xem milestone.
-   Tải tài liệu lên dự án tham gia, tải tài liệu về máy tính, xóa file do chính mình upload.
-   Cập nhật trạng thái task.
-   Comment.
-   Gửi yêu cầu gia hạn deadline.
-   Nhận notification realtime.

Trạng thái task:

``` text
TODO
IN_PROGRESS
DONE
```

------------------------------------------------------------------------

# 5. Các module chính

Backend nên được chia theo domain/module.

Các module chính dự kiến:

``` text
auth
users
projects
project-members
tasks
comments
roadmaps
milestones
deadline-extensions
project-files
notifications
activity-logs
reports
```

Có thể điều chỉnh tên module nếu cần để phù hợp với convention của
NestJS, nhưng không được làm thay đổi domain.

------------------------------------------------------------------------

# 6. Authentication

Hệ thống sử dụng JWT.

Luồng cơ bản:

``` text
Login
  ↓
Backend xác thực username/email + password
  ↓
Tạo JWT
  ↓
Frontend lưu authentication state
  ↓
Gửi JWT trong Authorization header
  ↓
Backend Guard xác thực token
  ↓
Role/Permission kiểm tra quyền
```

Header:

``` http
Authorization: Bearer <token>
```

Cần có:

-   Authentication Guard.
-   Role/Authorization Guard phù hợp.
-   Password hashing.
-   Validation.
-   JWT expiration.

Không lưu password dạng plain text.

------------------------------------------------------------------------

# 7. Quên mật khẩu

Chức năng Forgot Password sử dụng email.

Luồng:

``` text
User chọn Forgot Password
        ↓
Nhập email
        ↓
Backend tạo reset token
        ↓
Token có thời hạn
        ↓
Gửi email reset password
        ↓
User click link
        ↓
Frontend mở trang Reset Password
        ↓
Backend kiểm tra token
        ↓
Cho phép đặt password mới
```

Reset token dự kiến hết hạn sau:

``` text
15 phút
```

Backend sử dụng Nodemailer.

------------------------------------------------------------------------

# 8. Project

Project chứa các thông tin cơ bản như:

-   Name
-   Description
-   Start date
-   End date
-   Status
-   PM
-   Members
-   Tasks
-   Roadmap
-   Milestones

Project status có thể được thiết kế phù hợp với nghiệp vụ, nhưng phải
thống nhất giữa frontend, backend và database.

------------------------------------------------------------------------

# 9. Task

Task là đơn vị công việc chính.

Task cần hỗ trợ:

-   Title
-   Description
-   Status
-   Priority
-   Assignee
-   Creator
-   Project
-   Start date
-   Due date
-   Created date
-   Updated date

Trạng thái:

``` text
TODO
IN_PROGRESS
DONE
```

Task có thể được:

-   Tạo.
-   Chỉnh sửa.
-   Xóa.
-   Assign.
-   Reassign.
-   Cập nhật status.
-   Comment.
-   Yêu cầu gia hạn deadline.

------------------------------------------------------------------------

# 10. Kanban Board

Frontend cần có Kanban Board để quản lý task.

Các column tối thiểu:

``` text
TODO
IN_PROGRESS
DONE
```

Hỗ trợ:

-   Xem task.
-   Drag & Drop task giữa các column.
-   Quick view task.
-   Cập nhật trạng thái sau khi kéo task.
-   Đồng bộ trạng thái với backend.

Khi status thay đổi thành công, hệ thống có thể phát
notification/activity phù hợp.

------------------------------------------------------------------------

# 11. Roadmap và Milestone

Roadmap và Milestone không phải là cùng một khái niệm.

## Roadmap

Roadmap mô tả kế hoạch/phương hướng phát triển tổng thể của project theo
timeline.

## Milestone

Milestone là một mốc cụ thể trong project.

Ví dụ:

``` text
Roadmap
├── Requirement Analysis
│
├── Development
│   ├── Authentication
│   ├── Project Management
│   └── Task Management
│
└── Testing & Release
```

Một roadmap có thể có nhiều milestone.

------------------------------------------------------------------------

# 12. Quản lý tài liệu dự án (Project Documents & Files)

Tài liệu đính kèm là tài nguyên quan trọng phục vụ trao đổi nghiệp vụ, lưu trữ đặc tả và bàn giao trong từng dự án.

## Mục đích
Lưu trữ tập trung các tài liệu đính kèm theo từng dự án (tài liệu SRS, đặc tả API, file thiết kế UI/UX, hợp đồng, báo cáo tuần/tháng, mã nguồn nén...).

## Cơ chế lưu trữ & Xử lý
- Tệp tin được tải lên qua HTTP request `multipart/form-data`.
- Backend tiếp nhận bằng Multer, kiểm tra MIME type hợp lệ, sinh tên tệp mã hóa duy nhất trên ổ đĩa (`uploads/projects/`), giới hạn dung lượng tối đa 20MB.
- Lưu trữ metadata vào bảng `project_files`: tên file gốc (`file_name`), tên lưu trữ trên đĩa (`stored_name`), đường dẫn URL (`file_url`), dung lượng (`file_size`), định dạng MIME (`mime_type`), người tải lên (`uploaded_by`) và thời gian (`created_at`).
- Tải về (Download): Cung cấp endpoint stream tệp tin nhị phân với header `Content-Disposition` giữ nguyên tên file gốc.
- Xóa file: Tự động dọn dẹp file vật lý trên đĩa cứng khi bản ghi tài liệu bị xóa trong CSDL.

## Phân quyền thao tác
- **Xem & Tải về (Download)**: Tất cả thành viên trong dự án, PM phụ trách và Admin.
- **Tải lên (Upload)**: Thành viên thuộc dự án, PM phụ trách dự án và Admin.
- **Xóa tài liệu (Delete)**: Người tải file lên, PM phụ trách dự án hoặc Admin.

## Audit Trail
- Mọi hành vi tải lên (upload) và xóa file tài liệu đều được tự động ghi vết vào `activity_logs`.

------------------------------------------------------------------------

# 13. Comment

Comment dùng để trao đổi trong project/task.

User có quyền comment tùy theo quyền truy cập resource.

Comment cần lưu:

-   Author
-   Nội dung
-   Resource liên quan
-   CreatedAt
-   UpdatedAt nếu hỗ trợ chỉnh sửa

Admin cũng được phép comment.

------------------------------------------------------------------------

# 14. Deadline Extension

Member có thể yêu cầu gia hạn deadline.

Luồng:

``` text
Member
  ↓
Gửi request gia hạn
  ↓
Nhập lý do
  ↓
PM nhận notification
  ↓
PM xem request
  ↓
Approve / Reject
  ↓
Nếu approve → cập nhật deadline
```

Request cần có trạng thái, ví dụ:

``` text
PENDING
APPROVED
REJECTED
```

Không tự động thay đổi deadline khi Member gửi request.

------------------------------------------------------------------------

# 15. Notification và Activity Log

Hai chức năng này phải được phân biệt.

## Notification

Notification là thông báo dành cho user.

Ví dụ:

``` text
Bạn được assign task "Implement Login".

Task "Implement Login" đã chuyển sang DONE.

PM đã thay đổi deadline của task.

Bạn có một yêu cầu gia hạn deadline mới.
```

Notification phải hỗ trợ **realtime** bằng Socket.IO đối với các sự kiện
cần thông báo tức thời.

Frontend phải có cơ chế nhận event từ Socket.IO và cập nhật UI mà không
cần reload trang.

------------------------------------------------------------------------

## Activity Log

Activity Log ghi lại hoạt động của hệ thống/project.

Ví dụ:

``` text
Nguyễn Văn A created project "ERP System".

Nguyễn Văn B assigned task "Login API" to Nguyễn Văn C.

Nguyễn Văn C changed task status from TODO to IN_PROGRESS.

Nguyễn Văn B approved deadline extension.
```

Activity Log thiên về audit/history.

Notification thiên về thông báo cho người nhận.

Một hành động có thể tạo cả:

``` text
Activity Log
+
Notification
```

nhưng hai dữ liệu này không nên lưu như một entity duy nhất.

------------------------------------------------------------------------

# 16. Realtime với Socket.IO

Socket.IO được sử dụng cho các sự kiện cần cập nhật realtime.

Ví dụ:

``` text
Task status changed
Task assigned
Task deadline changed
New task created
Deadline extension request created
Deadline extension approved/rejected
New notification
```

Luồng:

``` text
Backend Event
      ↓
Socket.IO Gateway
      ↓
Connected User
      ↓
Frontend Socket.IO Client
      ↓
Update UI / Notification
```

Không dùng Socket.IO cho mọi API.

REST API vẫn là cơ chế chính cho CRUD.

------------------------------------------------------------------------

# 17. Database

Database:

``` text
MySQL
```

ORM:

``` text
TypeORM
```

Database cần được thiết kế theo quan hệ rõ ràng.

Các entity dự kiến:

``` text
User
Project
ProjectMember
Task
Comment
Roadmap
Milestone
DeadlineExtension
ProjectFile
Notification
ActivityLog
```

Có thể bổ sung bảng nếu nghiệp vụ thực tế yêu cầu.

Không tạo bảng dư thừa chỉ vì dự đoán tương lai.

------------------------------------------------------------------------

# 18. Quan hệ dữ liệu chính

Khái quát:

``` text
User
 ├── creates Projects
 ├── belongs to Projects
 ├── assigned Tasks
 ├── creates Comments
 ├── receives Notifications
 └── creates Activity Logs

Project
 ├── has Members
 ├── has Tasks
 ├── has Roadmap
 ├── has Milestones
 └── has Files (Project Documents)

Task
 ├── belongs to Project
 ├── assigned to User
 ├── has Comments
 └── has Deadline Extension Requests
```

Quan hệ many-to-many giữa User và Project nên thông qua bảng trung gian:

``` text
ProjectMember
```

------------------------------------------------------------------------

# 19. API

Backend cung cấp RESTful API.

Ví dụ:

``` text
POST   /auth/login
POST   /auth/forgot-password
POST   /auth/reset-password

GET    /users
POST   /users
GET    /users/:id
PATCH  /users/:id
PATCH  /users/:id/status

GET    /projects
POST   /projects
GET    /projects/:id
PATCH  /projects/:id
DELETE /projects/:id

GET    /projects/:id/members
POST   /projects/:id/members
DELETE /projects/:id/members/:userId

GET    /projects/:id/tasks
POST   /projects/:id/tasks

GET    /tasks/:id
PATCH  /tasks/:id
DELETE /tasks/:id

POST   /tasks/:id/comments
GET    /tasks/:id/comments

POST   /tasks/:id/deadline-extensions
PATCH  /deadline-extensions/:id

POST   /projects/:id/files
GET    /projects/:id/files
GET    /projects/:id/files/:fileId/download
DELETE /projects/:id/files/:fileId

GET    /notifications
PATCH  /notifications/:id/read
PATCH  /notifications/read-all

GET    /activity-logs
```

Đây chỉ là định hướng. AI Agent phải kiểm tra domain và cấu trúc hiện
tại trước khi tạo endpoint mới.

API phải có Swagger.

------------------------------------------------------------------------

# 20. Validation và Error Handling

Backend phải validate input.

Sử dụng cơ chế validation phù hợp của NestJS.

Các lỗi cần trả response nhất quán.

Ví dụ:

``` json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request"
}
```

Không trả stack trace hoặc thông tin nhạy cảm cho frontend trong
production.

------------------------------------------------------------------------

# 21. Frontend

Frontend sử dụng:

``` text
ReactJS
TypeScript
Ant Design
```

Các khu vực UI chính:

``` text
Login
Dashboard
Projects
Project Detail
Tasks
Kanban Board
Roadmap
Notifications
Users
Reports
Profile
```

UI cần responsive ở mức phù hợp với web application.

Ant Design là UI component library chính.

Không trộn quá nhiều UI library khác nếu không cần thiết.

------------------------------------------------------------------------

# 22. Dashboard

## Admin Dashboard

Có thể hiển thị:

-   Tổng số users.
-   Tổng số projects.
-   Tổng số tasks.
-   Task theo status.
-   Project đang hoạt động.
-   Một số thống kê/report tổng quan.

## PM Dashboard

Có thể hiển thị:

-   Project đang quản lý.
-   Task theo status.
-   Deadline sắp tới.
-   Tiến độ project.
-   Deadline extension requests.
-   Activity/notification liên quan.

## Member Dashboard

Có thể hiển thị:

-   Task được giao.
-   Task theo status.
-   Deadline sắp tới.
-   Project đang tham gia.
-   Notification.

------------------------------------------------------------------------

# 23. Report

Report dành cho Admin có thể tập trung vào thống kê tổng quan hệ thống.

Ví dụ:

-   Số lượng user theo role.
-   Số lượng project.
-   Số lượng task theo status.
-   Project đang hoạt động/hoàn thành.
-   Task quá hạn.
-   Thống kê tiến độ.

Không cần xây dựng hệ thống BI phức tạp.

------------------------------------------------------------------------

# 24. Internationalization

Dự án có kế hoạch hỗ trợ i18n.

Source nên có khu vực riêng cho translation, ví dụ:

``` text
i18n/
├── vi/
└── en/
```

Không hard-code toàn bộ text UI ở nhiều nơi nếu text cần dịch.

------------------------------------------------------------------------

# 25. ESLint và code quality

Dự án sử dụng ESLint.

Mục tiêu:

-   Code consistency.
-   Phát hiện lỗi phổ biến.
-   Giữ convention thống nhất.

Nếu project đã cấu hình formatter/linter thì AI Agent phải tuân thủ cấu
hình hiện tại thay vì tạo cấu hình mới.

------------------------------------------------------------------------

# 26. Git workflow

Có thể sử dụng branch theo feature:

``` text
main
develop
feature/auth
feature/projects
feature/tasks
feature/notifications
feature/roadmap
...
```

Không commit trực tiếp các thay đổi lớn vào branch chính nếu workflow
hiện tại yêu cầu feature branch.

Commit message nên rõ ràng.

Ví dụ:

``` text
feat: add project management
feat: implement task kanban
fix: handle expired reset token
feat: add realtime notifications
```

------------------------------------------------------------------------

# 27. Cấu trúc source

Cấu trúc cuối cùng phải tuân theo source structure đã được project owner
cung cấp/duyệt.

Không tự ý thay đổi toàn bộ structure.

Backend theo hướng module-based:

``` text
backend/
└── src/
    ├── modules/
    │   ├── auth/
    │   ├── users/
    │   ├── projects/
    │   ├── tasks/
    │   ├── comments/
    │   ├── roadmaps/
    │   ├── milestones/
    │   ├── deadline-extensions/
    │   ├── notifications/
    │   ├── activity-logs/
    │   └── reports/
    │
    ├── common/
    ├── config/
    ├── database/
    └── main.ts
```

Frontend theo hướng feature/page/component:

``` text
frontend/
└── src/
    ├── components/
    ├── pages/
    ├── layouts/
    ├── hooks/
    ├── services/
    ├── utils/
    ├── types/
    ├── i18n/
    └── App.tsx
```

Đây là cấu trúc định hướng. Nếu repository hiện tại đã có cấu trúc cụ
thể, hãy ưu tiên cấu trúc repository thực tế và không phá vỡ code đang
hoạt động.

------------------------------------------------------------------------

# 28. Quy tắc làm việc cho AI Agent

Trước khi code:

1.  Đọc toàn bộ source hiện tại.
2.  Đọc `package.json` của frontend và backend.
3.  Kiểm tra dependencies đã cài.
4.  Kiểm tra environment/config.
5.  Kiểm tra database/entity hiện tại.
6.  Kiểm tra API hiện tại.
7.  Kiểm tra routing hiện tại.
8.  Kiểm tra các module đã tồn tại.
9.  Xác định phần nào đã hoàn thành.
10. Chỉ sau đó mới bắt đầu thay đổi code.

Khi thực hiện một feature:

``` text
Requirement
    ↓
Database / Entity
    ↓
DTO / Validation
    ↓
Repository / TypeORM
    ↓
Service
    ↓
Controller
    ↓
Swagger
    ↓
Socket.IO nếu cần realtime
    ↓
Frontend API Service
    ↓
State / Hook
    ↓
Page / Component
    ↓
UI
    ↓
Test
```

------------------------------------------------------------------------

# 29. Không được tự ý làm

AI Agent không được:

-   Đổi TypeScript sang JavaScript.
-   Đổi NestJS sang Express.
-   Đổi TypeORM sang Prisma/Sequelize.
-   Đổi MySQL sang MongoDB/Supabase.
-   Đổi ReactJS sang Next.js.
-   Xóa module đang hoạt động nếu chưa có lý do.
-   Xóa database migration/entity hiện tại tùy tiện.
-   Tạo duplicate service/API.
-   Tạo duplicate utility.
-   Hard-code credentials.
-   Bỏ qua authorization.
-   Dùng mock data thay cho API thật khi feature đã có backend.
-   Dùng polling thay cho Socket.IO ở những chức năng đã yêu cầu
    realtime.
-   Tạo Clean Architecture phức tạp nếu không cần thiết.

------------------------------------------------------------------------

# 30. Cách xử lý khi requirement chưa rõ

Nếu requirement chưa rõ:

1.  Kiểm tra source hiện tại.
2.  Kiểm tra các type/entity/API liên quan.
3.  Suy luận từ domain hiện tại.
4.  Ưu tiên giải pháp đơn giản và nhất quán.
5.  Không tự ý mở rộng scope.

Nếu một thay đổi có thể ảnh hưởng đến database, API hoặc kiến trúc tổng
thể, phải thông báo rõ trước khi thực hiện thay đổi lớn.

------------------------------------------------------------------------

# 31. Mục tiêu cuối cùng

Sản phẩm cuối cùng phải là một hệ thống quản lý công việc và dự án có
thể chạy thực tế với:

``` text
ReactJS
+ TypeScript
+ Ant Design
        ↓
REST API
        ↓
NestJS
+ TypeScript
+ TypeORM
        ↓
MySQL
```

và:

``` text
Socket.IO
→ Realtime Notifications
```

Hệ thống phải có:

-   Authentication.
-   Authorization.
-   User management.
-   Project management.
-   Project members.
-   Task management.
-   Kanban board.
-   Roadmap.
-   Milestones.
-   Project documents / files.
-   Comments.
-   Deadline extension.
-   Realtime notifications.
-   Activity logs.
-   Dashboard.
-   Reports.
-   Forgot password.
-   i18n.
-   Swagger API documentation.

Ưu tiên cao nhất:

> **Đúng nghiệp vụ → Code rõ ràng → Kiến trúc nhất quán → Dễ bảo trì →
> Phù hợp phạm vi đồ án tốt nghiệp.**
