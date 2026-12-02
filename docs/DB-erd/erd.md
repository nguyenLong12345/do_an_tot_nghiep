# THIẾT KẾ CƠ SỞ DỮ LIỆU (DATABASE ERD & DATA DICTIONARY)

## Đề tài: Xây dựng hệ thống quản lý công việc và dự án cho doanh nghiệp
* **Hệ quản trị CSDL**: MySQL 8.x
* **Công cụ ORM**: TypeORM (NestJS)
* **Quy chuẩn chuẩn hóa**: Chuẩn hóa dạng 3 (Third Normal Form - 3NF)

---

## 1. SƠ ĐỒ THỰC THỂ QUAN HỆ (ERD - MERMAID DIAGRAM)

```mermaid
erDiagram
    users ||--o{ projects : "manages"
    users ||--o{ project_members : "joins"
    projects ||--o{ project_members : "contains"
    
    projects ||--o{ roadmaps : "has"
    projects ||--o{ milestones : "has"
    roadmaps ||--o{ milestones : "groups"
    
    projects ||--o{ tasks : "contains"
    milestones ||--o{ tasks : "tracks"
    users ||--o{ tasks : "assigned_to"
    users ||--o{ tasks : "created_by"
    
    tasks ||--o{ task_assignees : "assigns"
    users ||--o{ task_assignees : "participates"
    
    tasks ||--o{ task_comments : "has"
    users ||--o{ task_comments : "writes"
    task_comments ||--o{ task_comments : "replies_to"
    
    tasks ||--o{ deadline_extensions : "requests"
    users ||--o{ deadline_extensions : "requested_by"
    users ||--o{ deadline_extensions : "reviewed_by"
    
    users ||--o{ notifications : "receives"
    users ||--o{ notifications : "sends"
    projects ||--o{ notifications : "belongs_to"
    
    users ||--o{ activity_logs : "performs"
    projects ||--o{ activity_logs : "logs_in"
    
    projects ||--o{ project_files : "contains"
    users ||--o{ project_files : "uploads"

    users {
        int id PK
        string email UK
        string password
        string full_name
        string phone
        string avatar_url
        string department
        string position
        string address
        date date_of_birth
        string gender "MALE, FEMALE, OTHER"
        text bio
        string role "ADMIN, PM, MEMBER"
        string status "ACTIVE, INACTIVE"
        string reset_password_token
        datetime reset_password_expires
        datetime created_at
        datetime updated_at
    }

    projects {
        int id PK
        string name
        text description
        string status "PLANNING, IN_PROGRESS, COMPLETED, ON_HOLD, CANCELLED"
        date start_date
        date due_date
        int manager_id FK
        datetime created_at
        datetime updated_at
    }

    project_members {
        int id PK
        int project_id FK
        int user_id FK
        string role_in_project "LEAD, MEMBER"
        datetime joined_at
    }

    roadmaps {
        int id PK
        int project_id FK
        string title
        text description
        date start_date
        date end_date
        int order_index
        datetime created_at
        datetime updated_at
    }

    milestones {
        int id PK
        int project_id FK
        int roadmap_id FK
        string title
        text description
        date due_date
        string status "PENDING, IN_PROGRESS, COMPLETED"
        datetime created_at
        datetime updated_at
    }

    tasks {
        int id PK
        int project_id FK
        int milestone_id FK
        string title
        text description
        string status "TODO, IN_PROGRESS, DONE"
        string priority "LOW, MEDIUM, HIGH, URGENT"
        int assignee_id FK
        int creator_id FK
        date start_date
        date due_date
        datetime completed_at
        datetime created_at
        datetime updated_at
    }

    task_assignees {
        int task_id PK,FK
        int user_id PK,FK
    }

    task_comments {
        int id PK
        int task_id FK
        int user_id FK
        int parent_id FK
        text content
        datetime created_at
        datetime updated_at
    }

    deadline_extensions {
        int id PK
        int task_id FK
        int requester_id FK
        int reviewer_id FK
        date current_due_date
        date proposed_due_date
        text reason
        text note
        string status "PENDING, APPROVED, REJECTED"
        datetime reviewed_at
        datetime created_at
        datetime updated_at
    }

    notifications {
        int id PK
        int user_id FK
        int sender_id FK
        string title
        text content
        string type
        string reference_type
        int reference_id
        int project_id FK
        boolean is_read
        datetime read_at
        datetime created_at
    }

    activity_logs {
        int id PK
        int user_id FK
        int project_id FK
        string action
        string entity_type
        int entity_id
        text details
        string ip_address
        datetime created_at
    }

    project_files {
        int id PK
        int project_id FK
        int uploaded_by FK
        string file_name
        string stored_name
        string file_url
        int file_size
        string mime_type
        datetime created_at
        datetime updated_at
    }
```

---

## 2. TỪ ĐIỂN DỮ LIỆU CHI TIẾT (DATA DICTIONARY)

### 2.1 Bảng `users` (Quản lý người dùng & Tài khoản)
Lưu trữ toàn bộ thông tin đăng nhập, hồ sơ cá nhân và vai trò của người dùng trong hệ thống.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | | Khóa chính duy nhất |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL | | Email đăng nhập công việc |
| `password` | VARCHAR(255) | NOT NULL | | Mật khẩu băm bằng bcryptjs (ẩn mặc định) |
| `full_name` | VARCHAR(255) | NOT NULL | | Họ và tên đầy đủ |
| `phone` | VARCHAR(20) | NULL | | Số điện thoại liên hệ |
| `avatar_url` | VARCHAR(500) | NULL | | Đường dẫn ảnh đại diện cục bộ (`/uploads/avatars/...`) |
| `department` | VARCHAR(100) | NULL | | Phòng ban / Bộ phận trực thuộc |
| `position` | VARCHAR(100) | NULL | | Chức danh / Vị trí chuyên môn |
| `address` | VARCHAR(255) | NULL | | Địa chỉ cư trú |
| `date_of_birth` | DATE | NULL | | Ngày tháng năm sinh |
| `gender` | ENUM | NULL | | Giới tính: `'MALE'`, `'FEMALE'`, `'OTHER'` |
| `bio` | TEXT | NULL | | Giới thiệu ngắn về bản thân |
| `role` | ENUM | NOT NULL | `'MEMBER'` | Vai trò hệ thống: `'ADMIN'`, `'PM'`, `'MEMBER'` |
| `status` | ENUM | NOT NULL | `'ACTIVE'` | Trạng thái: `'ACTIVE'`, `'INACTIVE'` |
| `reset_password_token` | VARCHAR(255) | NULL | | Mã bảo mật đặt lại mật khẩu |
| `reset_password_expires`| DATETIME | NULL | | Thời điểm hết hạn token (15 phút) |
| `created_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP` | Thời điểm tạo tài khoản |
| `updated_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP ON UPDATE` | Thời điểm cập nhật cuối cùng |

* **Chỉ mục (Indexes)**:
  - `uk_users_email` (UNIQUE) trên `email`
  - `idx_users_role_status` trên `(role, status)` phục vụ lọc danh sách nhân sự

---

### 2.2 Bảng `projects` (Quản lý thông tin dự án)
Lưu thông tin tổng thể của từng dự án được triển khai trong doanh nghiệp.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | | Khóa chính duy nhất |
| `name` | VARCHAR(255) | NOT NULL | | Tên dự án |
| `description` | TEXT | NULL | | Mô tả mục tiêu, phạm vi dự án |
| `status` | ENUM | NOT NULL | `'PLANNING'` | Trạng thái: `'PLANNING'`, `'IN_PROGRESS'`, `'COMPLETED'`, `'ON_HOLD'`, `'CANCELLED'` |
| `start_date` | DATE | NULL | | Ngày khởi động dự án |
| `due_date` | DATE | NULL | | Hạn hoàn thành dự kiến |
| `manager_id` | INT UNSIGNED | NOT NULL, FK | | Quản lý dự án (PM) chịu trách nhiệm chính |
| `created_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP` | Thời điểm tạo |
| `updated_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP ON UPDATE` | Thời điểm cập nhật |

* **Ràng buộc khóa ngoại**:
  - `fk_projects_manager`: `manager_id` $\rightarrow$ `users(id)` ON DELETE RESTRICT
* **Chỉ mục (Indexes)**:
  - `idx_projects_status` trên `status`
  - `idx_projects_manager` trên `manager_id`

---

### 2.3 Bảng `project_members` (Thành viên tham gia dự án)
Bảng trung gian kết nối quan hệ Many-to-Many giữa `users` và `projects`.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | | Khóa chính duy nhất |
| `project_id` | INT UNSIGNED | NOT NULL, FK | | Mã dự án |
| `user_id` | INT UNSIGNED | NOT NULL, FK | | Mã thành viên tham gia |
| `role_in_project` | ENUM | NOT NULL | `'MEMBER'` | Vai trò trong dự án: `'LEAD'`, `'MEMBER'` |
| `joined_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP` | Thời điểm tham gia dự án |

* **Ràng buộc & Chỉ mục**:
  - `fk_pm_project`: `project_id` $\rightarrow$ `projects(id)` ON DELETE CASCADE
  - `fk_pm_user`: `user_id` $\rightarrow$ `users(id)` ON DELETE CASCADE
  - `uk_project_user`: UNIQUE trên `(project_id, user_id)` (Một user chỉ được thêm 1 lần vào dự án)
  - `idx_pm_project` trên `project_id`
  - `idx_pm_user` trên `user_id`

---

### 2.4 Bảng `roadmaps` (Lộ trình phát triển)
Quản lý các giai đoạn (Phase) phát triển chiến lược của dự án.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | | Khóa chính |
| `project_id` | INT UNSIGNED | NOT NULL, FK | | Thuộc dự án nào |
| `title` | VARCHAR(255) | NOT NULL | | Tên giai đoạn (Ví dụ: "Giai đoạn 1: MVP") |
| `description` | TEXT | NULL | | Chi tiết mục tiêu giai đoạn |
| `start_date` | DATE | NULL | | Ngày bắt đầu giai đoạn |
| `end_date` | DATE | NULL | | Ngày kết thúc giai đoạn |
| `order_index` | INT | NOT NULL | `0` | Thứ tự sắp xếp hiển thị lộ trình |
| `created_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP` | Ngày tạo |
| `updated_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP ON UPDATE` | Ngày cập nhật |

* **Ràng buộc khóa ngoại**:
  - `fk_roadmaps_project`: `project_id` $\rightarrow$ `projects(id)` ON DELETE CASCADE
* **Chỉ mục (Indexes)**:
  - `idx_roadmaps_project` trên `(project_id, order_index)`

---

### 2.5 Bảng `milestones` (Cột mốc dự án)
Quản lý các mốc bàn giao cụ thể, có thể gắn trực tiếp vào Dự án hoặc vào một Giai đoạn Roadmap.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | | Khóa chính |
| `project_id` | INT UNSIGNED | NOT NULL, FK | | Thuộc dự án nào |
| `roadmap_id` | INT UNSIGNED | NULL, FK | | Thuộc lộ trình nào (tùy chọn) |
| `title` | VARCHAR(255) | NOT NULL | | Tiêu đề mốc bàn giao |
| `description` | TEXT | NULL | | Mô tả sản phẩm bàn giao |
| `due_date` | DATE | NOT NULL | | Hạn bàn giao của mốc |
| `status` | ENUM | NOT NULL | `'PENDING'` | Trạng thái: `'PENDING'`, `'IN_PROGRESS'`, `'COMPLETED'` |
| `created_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP` | Ngày tạo |
| `updated_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP ON UPDATE` | Ngày cập nhật |

* **Ràng buộc khóa ngoại**:
  - `fk_milestones_project`: `project_id` $\rightarrow$ `projects(id)` ON DELETE CASCADE
  - `fk_milestones_roadmap`: `roadmap_id` $\rightarrow$ `roadmaps(id)` ON DELETE SET NULL
* **Chỉ mục (Indexes)**:
  - `idx_milestones_project_due` trên `(project_id, due_date)` (Tối ưu truy vấn dòng thời gian)
  - `idx_milestones_roadmap` trên `roadmap_id`

---

### 2.6 Bảng `tasks` (Công việc & Thẻ Kanban)
Thực thể trung tâm của hệ thống, quản lý chi tiết từng công việc trong dự án.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | | Khóa chính duy nhất |
| `project_id` | INT UNSIGNED | NOT NULL, FK | | Dự án chứa công việc |
| `milestone_id` | INT UNSIGNED | NULL, FK | | Thuộc cột mốc nào (tùy chọn) |
| `title` | VARCHAR(255) | NOT NULL | | Tiêu đề công việc |
| `description` | TEXT | NULL | | Mô tả chi tiết yêu cầu kỹ thuật |
| `status` | ENUM | NOT NULL | `'TODO'` | Cột Kanban: `'TODO'`, `'IN_PROGRESS'`, `'DONE'` |
| `priority` | ENUM | NOT NULL | `'MEDIUM'` | Mức ưu tiên: `'LOW'`, `'MEDIUM'`, `'HIGH'`, `'URGENT'` |
| `assignee_id` | INT UNSIGNED | NULL, FK | | Người phụ trách chính (tương thích ngược) |
| `creator_id` | INT UNSIGNED | NOT NULL, FK | | Người tạo công việc (PM hoặc Admin) |
| `start_date` | DATE | NULL | | Ngày bắt đầu thực hiện |
| `due_date` | DATE | NULL | | Hạn chót hoàn thành (Deadline) |
| `completed_at` | TIMESTAMP | NULL | | Thời điểm thực tế chuyển sang `DONE` |
| `created_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP` | Thời điểm tạo |
| `updated_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP ON UPDATE` | Thời điểm cập nhật |

* **Ràng buộc khóa ngoại**:
  - `fk_tasks_project`: `project_id` $\rightarrow$ `projects(id)` ON DELETE CASCADE
  - `fk_tasks_milestone`: `milestone_id` $\rightarrow$ `milestones(id)` ON DELETE SET NULL
  - `fk_tasks_assignee`: `assignee_id` $\rightarrow$ `users(id)` ON DELETE SET NULL
  - `fk_tasks_creator`: `creator_id` $\rightarrow$ `users(id)` ON DELETE RESTRICT
* **Chỉ mục (Indexes)**:
  - `idx_tasks_project_status` trên `(project_id, status)` (Tối ưu tải bảng Kanban)
  - `idx_tasks_assignee_status` trên `(assignee_id, status)` (Cho Member Dashboard)
  - `idx_tasks_due_date` trên `due_date` (Cho cảnh báo quá hạn)

---

### 2.6.1 Bảng `task_assignees` (Phân công nhiều nhân sự cho công việc)
Bảng trung gian kết nối quan hệ Many-to-Many giữa `tasks` và `users`, cho phép một công việc có nhiều người cùng thực hiện.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `task_id` | INT UNSIGNED | PK, NOT NULL, FK | | Mã công việc |
| `user_id` | INT UNSIGNED | PK, NOT NULL, FK | | Mã người tham gia thực hiện |

* **Ràng buộc khóa ngoại & Chỉ mục**:
  - `PRIMARY KEY (task_id, user_id)`
  - `fk_task_assignees_task`: `task_id` $\rightarrow$ `tasks(id)` ON DELETE CASCADE
  - `fk_task_assignees_user`: `user_id` $\rightarrow$ `users(id)` ON DELETE CASCADE
  - `idx_task_assignees_user` trên `user_id`

---

### 2.7 Bảng `task_comments` (Bình luận trong công việc)
Lưu trữ trao đổi thảo luận giữa các thành viên liên quan đến công việc, hỗ trợ bình luận phân cấp (Threaded Reply).

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | | Khóa chính |
| `task_id` | INT UNSIGNED | NOT NULL, FK | | Bình luận trong task nào |
| `user_id` | INT UNSIGNED | NOT NULL, FK | | Người viết bình luận |
| `parent_id` | INT UNSIGNED | NULL, FK | | ID bình luận gốc được phản hồi (Threaded Reply) |
| `content` | TEXT | NOT NULL | | Nội dung thảo luận |
| `created_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP` | Thời gian gửi |
| `updated_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP ON UPDATE` | Thời gian chỉnh sửa |

* **Ràng buộc khóa ngoại & Chỉ mục**:
  - `fk_comments_task`: `task_id` $\rightarrow$ `tasks(id)` ON DELETE CASCADE
  - `fk_comments_user`: `user_id` $\rightarrow$ `users(id)` ON DELETE CASCADE
  - `fk_comments_parent`: `parent_id` $\rightarrow$ `task_comments(id)` ON DELETE CASCADE
  - `idx_comments_task` trên `task_id`
  - `idx_comments_parent` trên `parent_id`

---

### 2.8 Bảng `deadline_extensions` (Yêu cầu gia hạn hạn chót)
Quản lý quy trình phê duyệt kéo dài thời hạn công việc giữa Member và PM.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | | Khóa chính |
| `task_id` | INT UNSIGNED | NOT NULL, FK | | Task cần xin gia hạn |
| `requester_id` | INT UNSIGNED | NOT NULL, FK | | Member gửi yêu cầu |
| `reviewer_id` | INT UNSIGNED | NULL, FK | | PM duyệt / từ chối |
| `current_due_date` | DATE | NOT NULL | | Hạn chót cũ trước khi xin |
| `proposed_due_date`| DATE | NOT NULL | | Hạn chót mới mong muốn |
| `reason` | TEXT | NOT NULL | | Lý do trở ngại, phát sinh |
| `note` | TEXT | NULL | | Phản hồi của PM khi phê duyệt/từ chối |
| `status` | ENUM | NOT NULL | `'PENDING'` | Trạng thái: `'PENDING'`, `'APPROVED'`, `'REJECTED'` |
| `reviewed_at` | TIMESTAMP | NULL | | Thời điểm PM đưa ra quyết định |
| `created_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP` | Thời điểm gửi đơn |
| `updated_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP ON UPDATE` | Thời điểm cập nhật |

* **Ràng buộc khóa ngoại**:
  - `fk_extensions_task`: `task_id` $\rightarrow$ `tasks(id)` ON DELETE CASCADE
  - `fk_extensions_requester`: `requester_id` $\rightarrow$ `users(id)` ON DELETE CASCADE
  - `fk_extensions_reviewer`: `reviewer_id` $\rightarrow$ `users(id)` ON DELETE SET NULL
* **Chỉ mục (Indexes)**:
  - `idx_extensions_task` trên `task_id`
  - `idx_extensions_status` trên `status` (Lọc nhanh các đơn đang chờ `PENDING`)
  - `idx_extensions_requester` trên `requester_id` (Lọc đơn theo người gửi)

---

### 2.9 Bảng `notifications` (Thông báo người dùng qua Socket.IO)
Lưu trữ thông báo cá nhân hóa, được đẩy realtime qua Socket.IO tới người nhận.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | | Khóa chính |
| `user_id` | INT UNSIGNED | NOT NULL, FK | | Người nhận thông báo |
| `sender_id` | INT UNSIGNED | NULL, FK | | Người kích hoạt hành động phát sinh thông báo |
| `title` | VARCHAR(255) | NOT NULL | | Tiêu đề thông báo ngắn |
| `content` | TEXT | NOT NULL | | Nội dung chi tiết thông báo |
| `type` | ENUM | NOT NULL | `'SYSTEM'` | Loại thông báo: `'TASK_CREATED'`, `'TASK_ASSIGNED'`, `'TASK_UPDATED'`, `'TASK_STATUS_CHANGED'`, `'DEADLINE_CHANGED'`, `'DEADLINE_REQUEST'`, `'DEADLINE_APPROVED'`, `'DEADLINE_REJECTED'`, `'COMMENT_ADDED'`, `'COMMENT_REPLIED'`, `'PROJECT_MEMBER_ADDED'`, `'PROJECT_MEMBER_REMOVED'`, `'PROJECT_UPDATED'`, `'FILE_UPLOADED'`, `'TASK_OVERDUE'`, `'SYSTEM'` |
| `reference_type`| ENUM | NOT NULL | `'SYSTEM'` | Thực thể liên kết: `'TASK'`, `'PROJECT'`, `'EXTENSION'`, `'SYSTEM'` |
| `reference_id` | INT UNSIGNED | NULL | | ID thực thể liên kết |
| `project_id` | INT UNSIGNED | NULL, FK | | ID dự án liên quan (phục vụ lọc theo dự án) |
| `is_read` | BOOLEAN | NOT NULL | `FALSE` | Trạng thái đã xem hay chưa |
| `read_at` | TIMESTAMP | NULL | | Thời điểm xem |
| `created_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP` | Thời điểm tạo |

* **Ràng buộc khóa ngoại**:
  - `fk_notifications_user`: `user_id` $\rightarrow$ `users(id)` ON DELETE CASCADE
  - `fk_notifications_sender`: `sender_id` $\rightarrow$ `users(id)` ON DELETE SET NULL
  - `fk_notifications_project`: `project_id` $\rightarrow$ `projects(id)` ON DELETE CASCADE
* **Chỉ mục (Indexes)**:
  - `idx_notifications_user_read` trên `(user_id, is_read)` (Tối ưu đếm số lượng chưa đọc)
  - `idx_notifications_user_created` trên `(user_id, created_at)` (Tối ưu trang danh sách thông báo)
  - `idx_notifications_sender` trên `sender_id`
  - `idx_notifications_project` trên `project_id`

---

### 2.10 Bảng `activity_logs` (Nhật ký kiểm toán hệ thống - Audit Trail)
Ghi nhận toàn bộ biến động quan trọng trong hệ thống, phục vụ tra soát minh bạch. Tách biệt hoàn toàn với `notifications`.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | | Khóa chính |
| `user_id` | INT UNSIGNED | NOT NULL, FK | | Người thực hiện hành vi |
| `project_id` | INT UNSIGNED | NULL, FK | | Dự án phát sinh hành vi (nếu có) |
| `action` | ENUM | NOT NULL | | Hành động: `'CREATE'`, `'UPDATE'`, `'DELETE'`, `'STATUS_CHANGE'`, `'ASSIGN'`, `'APPROVE'`, `'REJECT'`, `'LOGIN'`, `'LOCK'`, `'UNLOCK'`, `'BROADCAST'` |
| `entity_type` | ENUM | NOT NULL | | Đối tượng tác động: `'PROJECT'`, `'TASK'`, `'EXTENSION'`, `'MEMBER'`, `'COMMENT'`, `'ROADMAP'`, `'MILESTONE'`, `'USER'`, `'FILE'`, `'SYSTEM'`, `'AUTH'` |
| `entity_id` | INT UNSIGNED | NOT NULL | | ID của đối tượng bị tác động |
| `details` | TEXT | NULL | | Diễn giải chi tiết biến động |
| `ip_address` | VARCHAR(45) | NULL | | Địa chỉ IP của người dùng thực hiện (hỗ trợ IPv4/IPv6) |
| `created_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP` | Thời điểm thực hiện |

* **Ràng buộc khóa ngoại**:
  - `fk_logs_user`: `user_id` $\rightarrow$ `users(id)` ON DELETE CASCADE
  - `fk_logs_project`: `project_id` $\rightarrow$ `projects(id)` ON DELETE SET NULL
* **Chỉ mục (Indexes)**:
  - `idx_activity_logs_project_created` trên `(project_id, created_at)` (Dòng sự kiện dự án)
  - `idx_activity_logs_user_created` trên `(user_id, created_at)` (Lịch sử thao tác cá nhân)
  - `idx_activity_logs_entity` trên `(entity_type, entity_id)` (Lịch sử đối tượng cụ thể)

---

### 2.11 Bảng `project_files` (Quản lý tài liệu đính kèm dự án)
Lưu trữ thông tin metadata của các file tài liệu (SRS, báo cáo, thiết kế, hợp đồng) được tải lên dự án.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| `id` | INT UNSIGNED | PK, AUTO_INCREMENT | | Khóa chính |
| `project_id` | INT UNSIGNED | NOT NULL, FK | | Thuộc dự án nào |
| `uploaded_by` | INT UNSIGNED | NOT NULL, FK | | Thành viên tải file lên |
| `file_name` | VARCHAR(255) | NOT NULL | | Tên file gốc ban đầu (hiển thị cho user) |
| `stored_name` | VARCHAR(255) | NOT NULL | | Tên file đã mã hóa lưu trên ổ đĩa tránh trùng |
| `file_url` | VARCHAR(500) | NOT NULL | | Đường dẫn URL phục vụ tải file |
| `file_size` | INT UNSIGNED | NOT NULL | | Dung lượng file tính bằng bytes |
| `mime_type` | VARCHAR(100) | NOT NULL | | Định dạng file (PDF, DOCX, XLSX, PNG...) |
| `created_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP` | Thời điểm tải lên |
| `updated_at` | TIMESTAMP | NOT NULL | `CURRENT_TIMESTAMP ON UPDATE` | Thời điểm cập nhật cuối |

* **Ràng buộc khóa ngoại**:
  - `fk_pfiles_project`: `project_id` $\rightarrow$ `projects(id)` ON DELETE CASCADE
  - `fk_pfiles_user`: `uploaded_by` $\rightarrow$ `users(id)` ON DELETE CASCADE
* **Chỉ mục (Indexes)**:
  - `idx_project_files_project` trên `(project_id, created_at)` (Truy vấn danh sách file theo dự án)
  - `idx_project_files_uploader` trên `uploaded_by`

---

## 3. RÀNG BUỘC TOÀN VẸN & CHIẾN LƯỢC TỐI ƯU CƠ SỞ DỮ LIỆU

1. **Chuẩn hóa 3NF**:
   - Mọi thuộc tính không khóa đều phụ thuộc trực tiếp vào khóa chính, không có sự phụ thuộc bắc cầu.
   - Quan hệ nhiều-nhiều giữa `users` và `projects` được chuẩn hóa qua `project_members`.
   - Quan hệ nhiều-nhiều giữa `users` và `tasks` được chuẩn hóa qua `task_assignees`.
2. **Quy tắc xóa dữ liệu (ON DELETE Rules)**:
   - Dùng `CASCADE` cho các bảng phụ thuộc mạnh (xóa `project` thì tự động xóa sạch `tasks`, `milestones`, `roadmaps`, `project_members`, `project_files`, `notifications` thuộc về nó).
   - Dùng `RESTRICT` đối với `manager_id` hoặc `creator_id` để tránh việc vô tình xóa mất dữ liệu người tạo dự án/task.
   - Dùng `SET NULL` khi xóa người được assign (`assignee_id`) hoặc người duyệt gia hạn (`reviewer_id`), hoặc khi xóa dự án đối với bảng kiểm toán `activity_logs` để giữ vẹn nguyên lịch sử audit.
3. **Phân vùng chỉ mục (Composite Indexes)**:
   - Đặt chỉ mục kép trên các cột thường xuyên đi cùng nhau trong mệnh đề `WHERE` (`(project_id, status)`, `(user_id, is_read)`, `(project_id, due_date)`).
4. **Hỗ trợ Unicode toàn diện**:
   - Sử dụng bảng mã `utf8mb4` kết hợp collation `utf8mb4_unicode_ci` để hỗ trợ hiển thị tiếng Việt có dấu và icon cảm xúc trong bình luận mà không bị lỗi font chữ.
