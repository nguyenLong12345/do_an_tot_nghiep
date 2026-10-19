# THIẾT KẾ ĐẶC TẢ API (RESTFUL API SPECIFICATIONS)

## Đề tài: Xây dựng hệ thống quản lý công việc và dự án cho doanh nghiệp
* **Giao thức**: RESTful over HTTPS
* **Định dạng dữ liệu**: JSON (`Content-Type: application/json`)
* **Xác thực**: JWT Bearer Token (`Authorization: Bearer <token>`)
* **Base URL**: `/api/v1`

---

## 1. MÃ TRẠNG THÁI HTTP (HTTP STATUS CODES)

| Mã lỗi | Tên mã | Ý nghĩa & Ứng dụng |
| :--- | :--- | :--- |
| **200 OK** | Thành công | Trả về dữ liệu cho các request GET, PATCH thành công. |
| **201 Created** | Tạo mới thành công | Trả về tài nguyên vừa được tạo cho POST request. |
| **204 No Content** | Xóa thành công | DELETE thành công, không trả kèm nội dung body. |
| **400 Bad Request** | Lỗi dữ liệu đầu vào | Validation thất bại (class-validator / Zod). |
| **401 Unauthorized** | Chưa xác thực | Thiếu token, token sai hoặc token đã hết hạn. |
| **403 Forbidden** | Không có quyền | Đúng token nhưng không đủ role hoặc vi phạm Resource Ownership. |
| **404 Not Found** | Không tìm thấy | ID tài nguyên không tồn tại trong hệ thống. |
| **409 Conflict** | Trùng lặp dữ liệu | Email hoặc mã dự án đã tồn tại. |
| **500 Internal Error**| Lỗi máy chủ | Lỗi ngoại lệ chưa xử lý ở backend. |

---

## 2. FORMAT PHẢN HỒI CHUẨN (STANDARD RESPONSE FORMAT)

### Phản hồi thành công:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Thao tác thành công",
  "data": { ... }
}
```

### Phản hồi danh sách có phân trang:
```json
{
  "success": true,
  "statusCode": 200,
  "data": [ ... ],
  "meta": {
    "page": 1,
    "limit": 10,
    "totalItems": 45,
    "totalPages": 5
  }
}
```

### Phản hồi lỗi:
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Dữ liệu gửi lên không hợp lệ",
  "errors": [
    "email must be an email",
    "password must be longer than or equal to 6 characters"
  ]
}
```

---

## 3. DANH MỤC API ENDPOINTS CHI TIẾT THEO MODULE

### 3.1 Module: Auth (`/api/v1/auth`)

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng | Payload chính / Query |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | Public | Đăng nhập tài khoản | `{ email, password }` |
| `POST` | `/auth/forgot-password` | Public | Gửi email yêu cầu đặt lại mật khẩu | `{ email }` |
| `POST` | `/auth/reset-password` | Public | Đặt mật khẩu mới bằng token | `{ token, newPassword }` |
| `GET` | `/auth/me` | Authenticated | Lấy thông tin user hiện tại đang đăng nhập | Header `Authorization: Bearer <token>` |
| `PATCH`| `/auth/change-password` | Authenticated | Đổi mật khẩu cá nhân | `{ currentPassword, newPassword }` |

---

### 3.2 Module: Users (`/api/v1/users`)

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng | Payload chính / Query |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/users` | Admin, PM | Danh sách người dùng hệ thống | `?page=1&limit=10&search=...&role=...&status=...` |
| `POST` | `/users` | Admin | Tạo tài khoản nhân sự mới (PM, Member) | `{ email, password, fullName, phone, role }` |
| `GET` | `/users/:id` | Admin, PM, Member | Xem chi tiết hồ sơ người dùng | `params: id` |
| `PATCH`| `/users/:id` | Admin | Cập nhật thông tin tài khoản | `{ fullName, phone, avatarUrl, role }` |
| `PATCH`| `/users/:id/status` | Admin | Khóa / Kích hoạt tài khoản | `{ status: "ACTIVE" \| "INACTIVE" }` |

---

### 3.3 Module: Projects (`/api/v1/projects`)

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng | Payload chính / Query |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/projects` | All roles | Danh sách dự án (Admin xem hết, PM/Member xem dự án của mình) | `?page=1&limit=10&status=...&search=...` |
| `POST` | `/projects` | Admin, PM | Tạo mới dự án | `{ name, code, description, startDate, dueDate, managerId }` |
| `GET` | `/projects/:id` | Project Member, Admin | Xem chi tiết thông tin dự án | `params: id` |
| `PATCH`| `/projects/:id` | PM (sở hữu), Admin | Cập nhật thông tin dự án | `{ name, description, status, startDate, dueDate }` |
| `DELETE`| `/projects/:id` | Admin | Xóa dự án | `params: id` |

---

### 3.4 Module: Project Members (`/api/v1/projects/:projectId/members`)

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng | Payload chính / Query |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/projects/:projectId/members` | Project Member, Admin | Danh sách thành viên trong dự án | `params: projectId` |
| `POST` | `/projects/:projectId/members` | PM (sở hữu), Admin | Thêm thành viên vào dự án | `{ userId, roleInProject: "LEAD" \| "MEMBER" }` |
| `DELETE`| `/projects/:projectId/members/:userId`| PM (sở hữu), Admin | Xóa thành viên khỏi dự án | `params: projectId, userId` |

---

### 3.5 Module: Tasks (`/api/v1/tasks`)

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng | Payload chính / Query |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/projects/:projectId/tasks` | Project Member, Admin | Danh sách task của dự án (cho Kanban Board) | `?milestoneId=...&assigneeId=...&priority=...` |
| `POST` | `/projects/:projectId/tasks` | PM (sở hữu), Admin | Tạo task mới trong dự án | `{ title, description, priority, assigneeId, milestoneId, startDate, dueDate }` |
| `GET` | `/tasks/:id` | Project Member, Admin | Chi tiết task | `params: id` |
| `PATCH`| `/tasks/:id` | PM (sở hữu), Admin | Cập nhật thông tin task | `{ title, description, priority, assigneeId, milestoneId, dueDate }` |
| `PATCH`| `/tasks/:id/status` | Assignee, PM, Admin | Kéo thả đổi trạng thái task trên Kanban | `{ status: "TODO" \| "IN_PROGRESS" \| "DONE" }` |
| `DELETE`| `/tasks/:id` | PM (sở hữu), Admin | Xóa task | `params: id` |

---

### 3.6 Module: Comments (`/api/v1/tasks/:taskId/comments`)

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng | Payload chính / Query |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/tasks/:taskId/comments` | Project Member, Admin | Xem bình luận trong task | `params: taskId` |
| `POST` | `/tasks/:taskId/comments` | Project Member, Admin | Viết bình luận | `{ content }` |
| `PATCH`| `/comments/:id` | Author only | Sửa bình luận của chính mình | `{ content }` |
| `DELETE`| `/comments/:id` | Author only, Admin | Xóa bình luận | `params: id` |

---

### 3.7 Module: Roadmaps & Milestones

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng | Payload chính / Query |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/projects/:projectId/roadmaps` | Project Member, Admin | Xem lộ trình dự án | `params: projectId` |
| `POST` | `/projects/:projectId/roadmaps` | PM (sở hữu), Admin | Tạo giai đoạn roadmap | `{ title, description, startDate, endDate, orderIndex }` |
| `PATCH`| `/roadmaps/:id` | PM (sở hữu), Admin | Cập nhật roadmap | `{ title, description, startDate, endDate, orderIndex }` |
| `DELETE`| `/roadmaps/:id` | PM (sở hữu), Admin | Xóa roadmap | `params: id` |
| `GET` | `/projects/:projectId/milestones`| Project Member, Admin | Xem cột mốc dự án | `?roadmapId=...` |
| `POST` | `/projects/:projectId/milestones`| PM (sở hữu), Admin | Tạo cột mốc mới | `{ roadmapId, title, description, dueDate }` |
| `PATCH`| `/milestones/:id` | PM (sở hữu), Admin | Sửa cột mốc | `{ title, description, dueDate, status }` |
| `DELETE`| `/milestones/:id` | PM (sở hữu), Admin | Xóa cột mốc | `params: id` |

---

### 3.8 Module: Deadline Extensions (`/api/v1/deadline-extensions`)

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng | Payload chính / Query |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/tasks/:taskId/deadline-extensions`| Task Assignee | Gửi yêu cầu xin gia hạn | `{ proposedDueDate, reason }` |
| `GET` | `/projects/:projectId/deadline-extensions` | PM (sở hữu), Admin | Xem các yêu cầu trong dự án | `?status=PENDING` |
| `GET` | `/my/deadline-extensions` | Member | Xem các yêu cầu cá nhân đã gửi | `?status=...` |
| `PATCH`| `/deadline-extensions/:id/review` | PM (sở hữu), Admin | Duyệt hoặc từ chối gia hạn | `{ status: "APPROVED" \| "REJECTED", note }` |

---

### 3.9 Module: Notifications (`/api/v1/notifications`)

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng | Payload chính / Query |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/notifications` | Authenticated | Lấy danh sách thông báo của tôi | `?page=1&limit=15&isRead=false` |
| `PATCH`| `/notifications/:id/read` | Authenticated | Đánh dấu 1 thông báo là đã xem | `params: id` |
| `PATCH`| `/notifications/read-all` | Authenticated | Đánh dấu toàn bộ thông báo là đã xem | Không có body |
| `GET` | `/notifications/unread-count`| Authenticated | Đếm số lượng thông báo chưa đọc (badge) | Trả về `{ count: number }` |

---

### 3.10 Module: Activity Logs (`/api/v1/activity-logs`)

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng | Payload chính / Query |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/activity-logs` | Admin | Tra cứu nhật ký hoạt động toàn hệ thống | `?page=1&limit=20&userId=...&action=...` |
| `GET` | `/projects/:projectId/activity-logs` | PM, Admin | Tra cứu nhật ký trong phạm vi dự án | `?page=1&limit=20` |

---

### 3.11 Module: Dashboard & Reports (`/api/v1/dashboard`)

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng |
| :--- | :--- | :--- | :--- |
| `GET` | `/dashboard/admin` | Admin | Thống kê tổng quan: Users theo role, projects theo status, task breakdown |
| `GET` | `/dashboard/pm` | PM | Thống kê dự án phụ trách: Tiến độ, task quá hạn, đơn xin gia hạn chờ duyệt |
| `GET` | `/dashboard/member` | Member | Thống kê cá nhân: Task được giao theo cột, task sắp đến hạn (48h) |

---

### 3.12 Module: Project Files (`/api/v1/projects/:projectId/files`)

| Phương thức | Endpoint | Phân quyền | Mô tả chức năng | Payload chính / Query |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/projects/:projectId/files` | Project Member, Admin | Upload file tài liệu đính kèm vào dự án | `multipart/form-data` (`file`) |
| `GET` | `/projects/:projectId/files` | Project Member, Admin | Lấy danh sách tài liệu của dự án | `params: projectId` |
| `GET` | `/projects/:projectId/files/:fileId/download` | Project Member, Admin | Tải file về máy tính (binary stream) | `params: projectId, fileId` |
| `DELETE`| `/projects/:projectId/files/:fileId` | Owner, PM/Lead, Admin | Xóa file tài liệu khỏi hệ thống | `params: projectId, fileId` |

---

## 4. DANH MỤC EVENT REALTIME SOCKET.IO

| Tên Event (Client $\rightarrow$ Server) | Payload | Mục đích |
| :--- | :--- | :--- |
| `join_user_room` | `{ userId }` | Người dùng kết nối vào private room để nhận thông báo |
| `join_project_room` | `{ projectId }` | Người dùng vào màn hình dự án để nhận realtime Kanban update |
| `leave_project_room` | `{ projectId }` | Người dùng rời khỏi màn hình dự án |

| Tên Event (Server $\rightarrow$ Client) | Payload | Mục đích |
| :--- | :--- | :--- |
| `NOTIFICATION_RECEIVED` | `{ notification: NotificationEntity }` | Đẩy chuông thông báo trực tiếp tới user đích |
| `TASK_CREATED` | `{ taskId, title, projectId, assigneeId }` | Thông báo công việc mới được tạo trong dự án |
| `TASK_STATUS_CHANGED` | `{ taskId, status, updatedBy }` | Cập nhật ngay vị trí card trên Kanban Board của dự án |
| `TASK_ASSIGNED` | `{ taskId, title, assigneeId }` | Thông báo giao việc mới |
| `PROJECT_UPDATED` | `{ projectId, name, status }` | Thông báo cập nhật thông tin dự án |
| `DEADLINE_CHANGED` | `{ taskId, title, oldDueDate, newDueDate }` | Thông báo hạn chót task được điều chỉnh |
| `DEADLINE_EXTENSION_REQUESTED`| `{ extensionId, taskId, taskTitle, requesterName }` | Báo cho PM có đơn xin gia hạn mới |
| `DEADLINE_EXTENSION_REVIEWED` | `{ extensionId, taskId, status, newDueDate }` | Báo kết quả duyệt đơn cho Member |
