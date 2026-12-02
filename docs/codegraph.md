# CODE GRAPH DỰ ÁN - HỆ THỐNG QUẢN LÝ CÔNG VIỆC VÀ DỰ ÁN

Tài liệu này là **Bản đồ quan hệ mã nguồn toàn diện (End-to-End Code Graph)** của hệ thống. 
AI Agent và Developer **bắt buộc tra cứu tài liệu này trước khi lập trình tính năng mới hoặc fix bug** để nắm toàn bộ chuỗi phụ thuộc:
> **Database Entity ↔ DTO / Validation ↔ Service / Business Logic ↔ Controller / Gateway ↔ Frontend Service API ↔ React Hook / Page / UI Component**

---

## 1. Sơ Đồ Kiến Trúc Tổng Thể (System High-Level Topology)

```mermaid
graph TD
    subgraph Client ["Frontend (ReactJS + AntD)"]
        UI["Pages & Components\n(TasksPage, Kanban, ProjectDetail, Profile)"]
        HOOK["Custom Hooks & State\n(useAuth, useSocket, useTasks)"]
        FSVC["Frontend Services (Axios)\n(auth, task, project, comment, extension)"]
        SOCK_C["Socket.IO Client\n(/events namespace)"]
        
        UI --> HOOK
        HOOK --> FSVC
        HOOK --> SOCK_C
    end

    subgraph Server ["Backend (NestJS Layered Architecture)"]
        CTRL["Controllers (REST Endpoints)\n(/auth, /users, /projects, /tasks, ...)"]
        GW["EventsGateway (WebSocket)\n(Events: task:status-changed, comment:created, ...)"]
        SVC["Services (Business Rules & Ownership Guards)\n(Users, Projects, Tasks, Comments, Extensions, ...)"]
        DTO["DTOs & Validation (class-validator)"]
        REPO["TypeORM Repositories"]
        
        FSVC -- HTTP Request + JWT --> CTRL
        SOCK_C -- WebSocket Events --> GW
        CTRL --> DTO
        CTRL --> SVC
        GW --> SVC
        SVC --> REPO
    end

    subgraph Database ["Persistence Layer"]
        DB[(MySQL Database)]
        DISK[("Disk Storage (uploads/avatars, docs)")]
        
        REPO --> DB
        SVC --> DISK
    end
```

---

## 2. Chi Tiết Chuỗi Quan Hệ Theo Module (Module Code Graphs)

---

### Module 1: Người Dùng & Xác Thực (Users & Auth) - Sprint 0

```mermaid
graph LR
    subgraph DB_Auth [Database Layer]
        E_User[(User Entity)]
    end

    subgraph Backend_Auth [Backend NestJS]
        D_Auth[DTO: LoginDto, ForgotPasswordDto, CreateUserDto, UpdateUserDto]
        S_Auth[AuthService, UsersService, MailService]
        C_Auth[AuthController: /auth\nUsersController: /users]
        G_Auth[JwtAuthGuard, RolesGuard]
    end

    subgraph Frontend_Auth [Frontend ReactJS]
        API_Auth[auth.service.ts, user.service.ts]
        P_Auth[LoginPage, ForgotPasswordPage, ResetPasswordPage\nUserManagementPage, ProfilePage, ChangePasswordPage]
        C_Avatar[UserAvatar Component, getAvatarUrl Helper]
    end

    E_User <--> S_Auth
    S_Auth <--> C_Auth
    D_Auth --> C_Auth
    G_Auth --> C_Auth
    C_Auth <--> API_Auth
    API_Auth <--> P_Auth
    P_Auth <--> C_Avatar
```

* **Backend Files**:
  * Entity: [code/backend/src/modules/users/entities/user.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/users/entities/user.entity.ts)
  * DTO: `code/backend/src/modules/auth/dto/`, `code/backend/src/modules/users/dto/`
  * Services: `code/backend/src/modules/auth/auth.service.ts`, `code/backend/src/modules/users/users.service.ts`, `code/backend/src/modules/mail/mail.service.ts`
  * Controllers: `code/backend/src/modules/auth/auth.controller.ts`, `code/backend/src/modules/users/users.controller.ts`
  * Guards: `code/backend/src/common/guards/jwt-auth.guard.ts`, `code/backend/src/common/guards/roles.guard.ts`
* **Frontend Files**:
  * Services: [code/frontend/src/services/auth.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/auth.service.ts), [code/frontend/src/services/user.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/user.service.ts)
  * Pages: `code/frontend/src/pages/auth/`, `code/frontend/src/pages/users/user-management-page.tsx`, `code/frontend/src/pages/profile/profile-page.tsx`, `code/frontend/src/pages/profile/change-password-page.tsx`
  * Components: `code/frontend/src/components/common/user-avatar.tsx`, `code/frontend/src/components/protected-route.tsx`
* **Quy tắc cốt lõi**:
  * Tạo user mới: Mật khẩu mặc định là `123456`, form tạo mới tối giản (Email, Họ tên, SĐT, Vai trò).
  * Chỉnh sửa / Chi tiết user: Bổ sung các thông tin mở rộng doanh nghiệp (`department`, `position`, `gender`, `dateOfBirth`, `address`, `bio`).
  * Upload avatar: Lưu tại `uploads/avatars/`, xóa avatar cũ khi update. Không dùng URL avatar bên ngoài.

---

### Module 2: Dự Án & Thành Viên Dự Án (Projects & Members) - Sprint 1

```mermaid
graph LR
    subgraph DB_Proj [Database Layer]
        E_Proj[(Project Entity)]
        E_Member[(ProjectMember Entity)]
        E_User[(User Entity)]
    end

    subgraph Backend_Proj [Backend NestJS]
        D_Proj[DTO: CreateProjectDto, UpdateProjectDto, AddMemberDto]
        S_Proj[ProjectsService, ProjectMembersService]
        C_Proj[ProjectsController: /projects\nProjectMembersController: /projects/:id/members]
    end

    subgraph Frontend_Proj [Frontend ReactJS]
        API_Proj[project.service.ts]
        P_Proj[ProjectsPage, ProjectDetailPage]
        C_ProjComp[ProjectCard, ProjectFilter, ProjectMembersModal]
    end

    E_Proj --- E_Member
    E_Member --- E_User
    E_Proj <--> S_Proj
    E_Member <--> S_Proj
    D_Proj --> C_Proj
    S_Proj <--> C_Proj
    C_Proj <--> API_Proj
    API_Proj <--> P_Proj
    P_Proj <--> C_ProjComp
```

* **Backend Files**:
  * Entities: [code/backend/src/modules/projects/entities/project.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/projects/entities/project.entity.ts), [code/backend/src/modules/project-members/entities/project-member.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/project-members/entities/project-member.entity.ts)
  * DTO: `code/backend/src/modules/projects/dto/` (QueryProjectDto extends [code/backend/src/common/dto/pagination.dto.ts](file:///d:/project-htqlcv/code/backend/src/common/dto/pagination.dto.ts)), `code/backend/src/modules/project-members/dto/`
  * Utils: [code/backend/src/common/utils/date.util.ts](file:///d:/project-htqlcv/code/backend/src/common/utils/date.util.ts) (Chuẩn hóa ngày lịch & múi giờ `+07:00` cho Dashboard, Reports, Tasks, Extensions, ActivityLogs)
  * Services: `code/backend/src/modules/projects/projects.service.ts`, `code/backend/src/modules/project-members/project-members.service.ts`
  * Controllers: `code/backend/src/modules/projects/projects.controller.ts`, `code/backend/src/modules/project-members/project-members.controller.ts`
* **Frontend Files**:
  * Service: [code/frontend/src/services/project.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/project.service.ts)
  * Helpers: [code/frontend/src/utils/project.helper.ts](file:///d:/project-htqlcv/code/frontend/src/utils/project.helper.ts) (`getProjectDeadlineInfo`), [code/frontend/src/utils/date.ts](file:///d:/project-htqlcv/code/frontend/src/utils/date.ts), [code/frontend/src/utils/error.ts](file:///d:/project-htqlcv/code/frontend/src/utils/error.ts)
  * Pages: `code/frontend/src/pages/projects/projects-page.tsx`, `code/frontend/src/pages/projects/project-detail-page.tsx`
  * Components: `code/frontend/src/components/features/projects/` (`add-member-modal.tsx`, `member-detail-modal.tsx`, `project-card.tsx`, `project-form-modal.tsx`, `project-status-tag.tsx`)
* **Quy tắc cốt lõi**:
  * Dự án định danh trực tiếp bằng Tên dự án (`name`), không dùng mã dự án kỹ thuật (`code`).
  * Danh sách dự án hiển thị dạng bảng (Table view) mặc định kèm Avatar nhóm thành viên; Dạng thẻ (Grid card view) là chế độ hiển thị thay thế.
  * Không thêm Admin vào `ProjectMember` (Admin mặc định toàn quyền).
  * Tự động gán vai trò: Add user có system role PM $\rightarrow$ gán `LEAD`; Add user có system role Member $\rightarrow$ gán `MEMBER`.
  * Mọi thành viên trong dự án đều có quyền xem thông tin chi tiết của các thành viên cùng dự án trong tab Thành viên (`MemberDetailModal` + `GET /users/:id`).

---

### Module 3: Công Việc, Kanban, Bình Luận & Gia Hạn Deadline (Tasks & Extensions) - Sprint 2

```mermaid
graph TD
    subgraph DB_Task [Database Layer]
        E_Task[(Task Entity)]
        E_Comment[(TaskComment Entity)]
        E_Ext[(DeadlineExtension Entity)]
    end

    subgraph Backend_Task [Backend NestJS]
        D_Task[DTO: CreateTaskDto, UpdateTaskDto, TaskQueryDto, CreateCommentDto, ExtensionDto]
        S_Task[TasksService, TaskCommentsService, DeadlineExtensionsService]
        C_Task[TasksController: /tasks\nTaskCommentsController: /tasks/:id/comments\nDeadlineExtensionsController: /tasks/:id/extensions]
        GW_Task[EventsGateway (Socket.IO)]
    end

    subgraph Frontend_Task [Frontend ReactJS]
        API_Task[task.service.ts, comment.service.ts, extension.service.ts]
        P_Task[TasksPage (List View & Kanban View), ProjectDetailPage]
        C_TaskComp[TaskCard, TaskDetailModal, CommentSection, ExtensionModal]
    end

    E_Task --- E_Comment
    E_Task --- E_Ext
    E_Task <--> S_Task
    E_Comment <--> S_Task
    E_Ext <--> S_Task
    D_Task --> C_Task
    S_Task <--> C_Task
    S_Task -.Emit Events.-> GW_Task
    C_Task <--> API_Task
    GW_Task -.Realtime.-> C_TaskComp
    API_Task <--> P_Task
    P_Task <--> C_TaskComp
```

* **Backend Files**:
  * Entities:
    * Task: [code/backend/src/modules/tasks/entities/task.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/tasks/entities/task.entity.ts) (quan hệ Many-to-Many `task_assignees` cho phép phân công nhiều người)
    * TaskComment: [code/backend/src/modules/task-comments/entities/task-comment.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/task-comments/entities/task-comment.entity.ts) (hỗ trợ `parentId` cho bình luận phân cấp Threaded Reply)
    * DeadlineExtension: [code/backend/src/modules/deadline-extensions/entities/deadline-extension.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/deadline-extensions/entities/deadline-extension.entity.ts)
  * DTO: `code/backend/src/modules/tasks/dto/`, `code/backend/src/modules/task-comments/dto/`, `code/backend/src/modules/deadline-extensions/dto/`
  * Services: `code/backend/src/modules/tasks/tasks.service.ts` (findMyNewTasks, acknowledgeNewTasks), `code/backend/src/modules/task-comments/task-comments.service.ts`, `code/backend/src/modules/deadline-extensions/deadline-extensions.service.ts`
  * Controllers: `code/backend/src/modules/tasks/tasks.controller.ts` (/tasks, /tasks/my-new-tasks, /tasks/my-new-tasks/acknowledge, /projects/:projectId/tasks), `code/backend/src/modules/task-comments/task-comments.controller.ts`, `code/backend/src/modules/deadline-extensions/deadline-extensions.controller.ts`
  * Gateway: [code/backend/src/modules/events/events.gateway.ts](file:///d:/project-htqlcv/code/backend/src/modules/events/events.gateway.ts)
* **Frontend Files**:
  * Services: [code/frontend/src/services/task.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/task.service.ts) (getMyNewTasks, acknowledgeNewTasks), [code/frontend/src/services/comment.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/comment.service.ts), [code/frontend/src/services/extension.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/extension.service.ts)
  * Pages: `code/frontend/src/pages/tasks/tasks-page.tsx`, `code/frontend/src/pages/projects/project-detail-page.tsx`, `code/frontend/src/pages/extensions/deadline-extensions-page.tsx`
  * Components: `code/frontend/src/components/features/tasks/` ([NewTaskAlertModal.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/tasks/new-task-alert-modal.tsx) gắn trong MainLayout, TaskDetailModal, KanbanBoard, TaskListTable), `code/frontend/src/components/features/comments/`, `code/frontend/src/components/features/extensions/`
* **Quy tắc cốt lõi**:
  * Tuyệt đối không giao việc cho Admin (`Cannot assign task to Admin`).
  * Ẩn mã ID thô (`#id`, mã task); Cột thời hạn task chỉ hiển thị `dueDate`.
  * Form không có `(option)` / `(Tùy chọn)` (`requiredMark={false}`).
  * Phân quyền gia hạn: Admin, Quản lý chính (PM/Manager dự án) và Quản lý phụ (thành viên vai trò LEAD trong dự án) có quyền xem xét, phê duyệt hoặc từ chối gia hạn. Thành viên thực thi (Assignee) gửi yêu cầu xin gia hạn. LEAD/PM có quyền chỉnh sửa trực tiếp hạn công việc nên không cần tạo đơn xin gia hạn.
  * Phân quyền comment: Admin và LEAD/PM có quyền xóa comment bất kỳ; Member chỉ được xóa comment của mình.

---

### Module 4: Roadmap, Milestones & Tài Liệu Dự Án (Project Documents) - Sprint 3

```mermaid
graph LR
    subgraph DB_Roadmap [Database Layer]
        E_Roadmap[(Roadmap Entity)]
        E_Milestone[(Milestone Entity)]
        E_File[(ProjectFile Entity)]
    end

    subgraph Backend_Roadmap [Backend NestJS]
        D_File[DTO: QueryProjectFileDto]
        S_File[ProjectFilesService]
        C_File[ProjectFilesController: /projects/:projectId/files]
        S_Roadmap[RoadmapsService, MilestonesService]
        C_Roadmap[RoadmapsController, MilestonesController]
    end

    subgraph Frontend_Roadmap [Frontend ReactJS]
        API_Doc[document.service.ts]
        API_Roadmap[roadmap.service.ts, milestone.service.ts]
        P_Proj[ProjectDetailPage]
        C_DocTab[ProjectDocumentsTab]
        C_RoadmapComp[GanttTimeline, MilestoneCard]
    end

    E_File <--> S_File
    D_File --> C_File
    S_File <--> C_File
    C_File <--> API_Doc
    API_Doc <--> C_DocTab
    C_DocTab --> P_Proj

    E_Roadmap <--> S_Roadmap
    E_Milestone <--> S_Roadmap
    S_Roadmap <--> C_Roadmap
    C_Roadmap <--> API_Roadmap
    API_Roadmap <--> P_Proj
    P_Proj <--> C_RoadmapComp
```

* **Backend Files**:
  * Entities:
    * Roadmap: [code/backend/src/modules/roadmaps/entities/roadmap.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/roadmaps/entities/roadmap.entity.ts)
    * Milestone: [code/backend/src/modules/milestones/entities/milestone.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/milestones/entities/milestone.entity.ts)
    * ProjectFile: [code/backend/src/modules/project-files/entities/project-file.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/project-files/entities/project-file.entity.ts)
  * DTO: `code/backend/src/modules/roadmaps/dto/`, `code/backend/src/modules/milestones/dto/`, `code/backend/src/modules/project-files/dto/`
  * Services:
    * RoadmapsService: [code/backend/src/modules/roadmaps/roadmaps.service.ts](file:///d:/project-htqlcv/code/backend/src/modules/roadmaps/roadmaps.service.ts)
    * MilestonesService: [code/backend/src/modules/milestones/milestones.service.ts](file:///d:/project-htqlcv/code/backend/src/modules/milestones/milestones.service.ts)
    * ProjectFilesService: [code/backend/src/modules/project-files/project-files.service.ts](file:///d:/project-htqlcv/code/backend/src/modules/project-files/project-files.service.ts)
  * Controllers:
    * RoadmapsController: [code/backend/src/modules/roadmaps/roadmaps.controller.ts](file:///d:/project-htqlcv/code/backend/src/modules/roadmaps/roadmaps.controller.ts)
    * MilestonesController: [code/backend/src/modules/milestones/milestones.controller.ts](file:///d:/project-htqlcv/code/backend/src/modules/milestones/milestones.controller.ts)
    * ProjectFilesController: [code/backend/src/modules/project-files/project-files.controller.ts](file:///d:/project-htqlcv/code/backend/src/modules/project-files/project-files.controller.ts)
  * Modules: `RoadmapsModule`, `MilestonesModule`, `ProjectFilesModule`
* **Frontend Files**:
  * Types: [code/frontend/src/types/roadmap.ts](file:///d:/project-htqlcv/code/frontend/src/types/roadmap.ts), [code/frontend/src/types/document.ts](file:///d:/project-htqlcv/code/frontend/src/types/document.ts)
  * Services: [code/frontend/src/services/roadmap.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/roadmap.service.ts), [code/frontend/src/services/milestone.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/milestone.service.ts), [code/frontend/src/services/document.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/document.service.ts)
  * Helpers: [code/frontend/src/utils/file.ts](file:///d:/project-htqlcv/code/frontend/src/utils/file.ts) (`formatFileSize`)
  * Components:
    * [code/frontend/src/components/features/roadmap/project-roadmap-tab.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/roadmap/project-roadmap-tab.tsx)
    * [code/frontend/src/components/features/roadmap/milestone-detail-drawer.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/roadmap/milestone-detail-drawer.tsx)
    * [code/frontend/src/components/features/roadmap/milestone-form-modal.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/roadmap/milestone-form-modal.tsx)
    * [code/frontend/src/components/features/roadmap/milestone-status-tag.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/roadmap/milestone-status-tag.tsx)
    * [code/frontend/src/components/features/documents/project-documents-tab.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/documents/project-documents-tab.tsx)
  * Page: [code/frontend/src/pages/projects/project-detail-page.tsx](file:///d:/project-htqlcv/code/frontend/src/pages/projects/project-detail-page.tsx)
* **Quy tắc cốt lõi**:
  * 1 Dự án có DUY NHẤT 1 Lộ trình (1-to-1 Roadmap). Loại bỏ hoàn toàn khái niệm Phase/Giai đoạn/Chặng.
  * Cấu trúc phân cấp chuẩn: `Project ➔ Roadmap (1-1) ➔ Milestones ➔ Tasks`.
  * Task thuộc Project và có thể liên kết với Milestone (`milestoneId`), hoặc độc lập (`milestoneId = null`). Task chưa gắn cột mốc được nhóm trực quan ở khu vực "Chưa gắn Milestone" cuối Timeline.
  * Timeline Gantt chuyên nghiệp: Chia 2 khu vực rõ ràng — Cột bên trái cố định 380px (Tên Milestone, Tên Task, Assignee Avatar, Status), Khu vực bên phải cuộn ngang (Header Tuần/Tháng, Milestone diamond ◆, Task bars, Today marker với tính năng cuộn mượt).
  * 3 Chế độ hiển thị linh hoạt: `[ Timeline ]` (Gantt mặc định), `[ Danh sách ]` (AntD Table tra cứu, tìm kiếm, lọc theo cột mốc), `[ Milestones ]` (Bảng thống kê cột mốc, hạn chót và thanh tiến độ).
  * Milestone Detail Drawer: Click vào bất kỳ Milestone nào sẽ mở Drawer hiển thị chi tiết tiến độ, danh sách task con, cho phép PM thêm task trực tiếp hoặc sửa/xóa milestone.
  * Phân quyền: Thành viên được xem (Read-only); chỉ PM quản lý dự án hoặc Admin mới có quyền tạo, sửa, xóa cột mốc và phân bổ công việc.
  * Lưu trữ file đính kèm trên đĩa cục bộ `uploads/projects/`, giới hạn 20MB. Xóa file tự động dọn dẹp đĩa.

---

### Module 5: Thông Báo (Notifications) & Nhật Ký Hoạt Động (Activity Logs) - Sprint 4

```mermaid
graph TD
    subgraph Split_Domains [Độc Lập 100% Theo Rule 3.7]
        subgraph Notif_Domain [Domain: Personal Notifications]
            E_Notif[(Notification Entity)]
            S_Notif[NotificationsService]
            C_Notif[NotificationsController: /notifications]
            GW_Notif[EventsGateway: notification:new]
            UI_Notif[NotificationBell, NotificationDropdown]
        end

        subgraph Log_Domain [Domain: System Audit Trail]
            E_Log[(ActivityLog Entity)]
            S_Log[ActivityLogsService]
            C_Log[ActivityLogsController: /activity-logs]
            UI_Log[ActivityTimeline, ProjectAuditTrail]
        end
    end

    E_Notif <--> S_Notif <--> C_Notif <--> UI_Notif
    S_Notif -.Socket Emit.-> GW_Notif -.Push.-> UI_Notif

    E_Log <--> S_Log <--> C_Log <--> UI_Log
```

* **Tuyệt đối cấm**: Không gộp chung 2 bảng `Notification` và `ActivityLog`.
  * `Notification`: Lưu thông báo gửi đến từng cá nhân (đã đọc/chưa đọc, có socket realtime, hỗ trợ `projectId` để điều hướng chuẩn ngữ cảnh).
  * `ActivityLog`: Lưu vết kiểm toán hệ thống (Audit trail) gắn với dự án và hành động người dùng (hỗ trợ cả nhật ký hệ thống của riêng Admin với `projectId = null`).
* **Backend Files**:
  * Entities:
    * Notification: [code/backend/src/modules/notifications/entities/notification.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/notifications/entities/notification.entity.ts) (Bổ sung cột `projectId?: number | null` và index `idx_notifications_project`)
    * ActivityLog: [code/backend/src/modules/activity-logs/entities/activity-log.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/activity-logs/entities/activity-log.entity.ts)
  * DTO:
    * `CreateNotificationDto`, `QueryNotificationDto`, `BroadcastNotificationDto` in [code/backend/src/modules/notifications/dto/](file:///d:/project-htqlcv/code/backend/src/modules/notifications/dto/) (Bổ sung `projectId?` trong `CreateNotificationDto`)
    * `CreateActivityLogDto`, `QueryActivityLogDto` (hỗ trợ `scope` lọc phân hệ Admin: `ALL`, `USER`, `SECURITY`, `SYSTEM`, `PROJECT`) in [code/backend/src/modules/activity-logs/dto/](file:///d:/project-htqlcv/code/backend/src/modules/activity-logs/dto/)
  * Services:
    * NotificationsService: [code/backend/src/modules/notifications/notifications.service.ts](file:///d:/project-htqlcv/code/backend/src/modules/notifications/notifications.service.ts)
    * ActivityLogsService: [code/backend/src/modules/activity-logs/activity-logs.service.ts](file:///d:/project-htqlcv/code/backend/src/modules/activity-logs/activity-logs.service.ts) (ghi nhận vết kiểm toán từ UsersService, AuthService, NotificationsService, ProjectsService, TasksService...)
  * Controllers:
    * NotificationsController: [code/backend/src/modules/notifications/notifications.controller.ts](file:///d:/project-htqlcv/code/backend/src/modules/notifications/notifications.controller.ts) (/notifications, /notifications/broadcast, /notifications/broadcast/history)
    * ActivityLogsController: [code/backend/src/modules/activity-logs/activity-logs.controller.ts](file:///d:/project-htqlcv/code/backend/src/modules/activity-logs/activity-logs.controller.ts)
  * Modules: `NotificationsModule`, `ActivityLogsModule`
* **Frontend Files**:
  * Types:
    * [code/frontend/src/types/notification.ts](file:///d:/project-htqlcv/code/frontend/src/types/notification.ts) (Bổ sung `projectId?: number | null` vào `NotificationItem`)
    * [code/frontend/src/types/activity-log.ts](file:///d:/project-htqlcv/code/frontend/src/types/activity-log.ts) (Đồng bộ ActivityAction `LOGIN, LOCK, UNLOCK, BROADCAST` và ActivityEntityType `SYSTEM, AUTH`)
  * Services:
    * [code/frontend/src/services/notification.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/notification.service.ts)
    * [code/frontend/src/services/activity-log.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/activity-log.service.ts)
  * Components & Pages:
    * [code/frontend/src/components/features/notifications/notification-bell.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/notifications/notification-bell.tsx) (Gắn vào [code/frontend/src/layouts/main-layout.tsx](file:///d:/project-htqlcv/code/frontend/src/layouts/main-layout.tsx); nhấp thông báo công việc điều hướng trực tiếp vào `/projects/:projectId?tab=tasks&taskId=:taskId`, fallback qua `taskService.getTask`)
    * [code/frontend/src/components/features/notifications/broadcast-modal.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/notifications/broadcast-modal.tsx) (Modal Admin phát thông báo hệ thống)
    * [code/frontend/src/pages/notifications/notifications-page.tsx](file:///d:/project-htqlcv/code/frontend/src/pages/notifications/notifications-page.tsx) (Route `/notifications` hiển thị danh sách phân trang; nhấp thông báo công việc điều hướng chuẩn vào `/projects/:projectId?tab=tasks&taskId=:taskId`)
    * [code/frontend/src/pages/projects/project-detail-page.tsx](file:///d:/project-htqlcv/code/frontend/src/pages/projects/project-detail-page.tsx) (Nhận diện param `taskId` từ URL để tự động mở `TaskDetailModal` ngay trên tab Danh Sách Công Việc và dọn param sạch khi đóng)
    * [code/frontend/src/pages/activities/activity-logs-page.tsx](file:///d:/project-htqlcv/code/frontend/src/pages/activities/activity-logs-page.tsx) (Route `/activities` Activity Timeline SaaS gom nhóm theo ngày, Toolbar bộ lọc đa chiều, Segmented chuyển đổi phân hệ quản trị Admin: Tất cả, Nhân sự & Phân quyền, An ninh & Xác thực, Thông báo hệ thống, Dự án & Công việc)
    * [code/frontend/src/components/features/activity-logs/activity-timeline-item.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/activity-logs/activity-timeline-item.tsx) (Từng item hoạt động Linear/ClickUp style, hiển thị diff trạng thái/deadline, badge dự án, badge đăng nhập/khóa/mở khóa/phát thông báo, avatar không wrap)
    * [code/frontend/src/components/features/activity-logs/activity-detail-drawer.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/activity-logs/activity-detail-drawer.tsx) (Drawer trượt xem chi tiết thông tin thao tác, đối tượng và điều hướng nhanh)
    * [code/frontend/src/components/features/activity-logs/project-activity-tab.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/activity-logs/project-activity-tab.tsx) (Gắn vào [code/frontend/src/pages/projects/project-detail-page.tsx](file:///d:/project-htqlcv/code/frontend/src/pages/projects/project-detail-page.tsx))
* **Danh mục NotificationType chuẩn hóa**:
  * `TASK_ASSIGNED`: Giao việc mới cho thành viên.
  * `TASK_CREATED`: Thành viên tạo task mới $\rightarrow$ Báo PM/Lead dự án.
  * `TASK_UPDATED`: Cập nhật thông tin task $\rightarrow$ Báo Assignees & PM.
  * `TASK_STATUS_CHANGED`: Đổi trạng thái task (TODO / IN_PROGRESS / DONE).
  * `COMMENT_ADDED`: Bình luận mới trong task $\rightarrow$ Báo Assignee & PM.
  * `COMMENT_REPLIED`: Trả lời bình luận $\rightarrow$ Báo người tạo bình luận cha.
  * `DEADLINE_REQUEST` / `DEADLINE_APPROVED` / `DEADLINE_REJECTED`: Quy trình xin gia hạn deadline.
  * `PROJECT_MEMBER_ADDED` / `PROJECT_MEMBER_REMOVED`: Thêm/gỡ thành viên khỏi dự án.
  * `PROJECT_UPDATED`: Sửa thông tin dự án $\rightarrow$ Báo toàn bộ thành viên dự án.
  * `FILE_UPLOADED`: Tải tài liệu mới lên dự án $\rightarrow$ Báo toàn bộ thành viên dự án.
  * `TASK_OVERDUE`: Cảnh báo quá hạn công việc.
  * `SYSTEM`: Thông báo cấp quản trị / nền tảng.

---

### Module 6: Bảng Điều Khiển (Dashboard), Báo Cáo & Đa Ngôn Ngữ (i18n) - Sprint 5

```mermaid
graph LR
    subgraph Backend_Dash [Backend NestJS]
        S_Dash[DashboardService, ReportsService]
        C_Dash[DashboardController: /dashboard\nReportsController: /reports]
    end

    subgraph Frontend_Dash [Frontend ReactJS]
        P_Dash[DashboardPage: Role Tailored\n- Admin Dashboard\n- PM Dashboard\n- Member Dashboard]
        P_Rep[ReportsPage: /reports\n- Project Progress\n- Task Distribution\n- Member Performance]
        I18N[i18n Providers: vi / en]
    end

    S_Dash <--> C_Dash
    C_Dash <--> P_Dash
    C_Dash <--> P_Rep
    I18N --> P_Dash
```

* **Backend Files**:
  * DTO: [code/backend/src/modules/reports/dto/query-report.dto.ts](file:///d:/project-htqlcv/code/backend/src/modules/reports/dto/query-report.dto.ts), [code/backend/src/modules/reports/dto/report-response.dto.ts](file:///d:/project-htqlcv/code/backend/src/modules/reports/dto/report-response.dto.ts), [code/backend/src/modules/dashboard/dto/dashboard-overview.dto.ts](file:///d:/project-htqlcv/code/backend/src/modules/dashboard/dto/dashboard-overview.dto.ts)
  * Services: [code/backend/src/modules/reports/reports.service.ts](file:///d:/project-htqlcv/code/backend/src/modules/reports/reports.service.ts), [code/backend/src/modules/dashboard/dashboard.service.ts](file:///d:/project-htqlcv/code/backend/src/modules/dashboard/dashboard.service.ts)
  * Controllers: [code/backend/src/modules/reports/reports.controller.ts](file:///d:/project-htqlcv/code/backend/src/modules/reports/reports.controller.ts), [code/backend/src/modules/dashboard/dashboard.controller.ts](file:///d:/project-htqlcv/code/backend/src/modules/dashboard/dashboard.controller.ts)
  * Modules: `ReportsModule`, `DashboardModule`
* **Frontend Files**:
  * Types: [code/frontend/src/types/report.ts](file:///d:/project-htqlcv/code/frontend/src/types/report.ts), [code/frontend/src/types/dashboard.ts](file:///d:/project-htqlcv/code/frontend/src/types/dashboard.ts)
  * Services: [code/frontend/src/services/report.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/report.service.ts), [code/frontend/src/services/dashboard.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/dashboard.service.ts)
  * Helpers: [code/frontend/src/utils/progress-evaluation.helper.ts](file:///d:/project-htqlcv/code/frontend/src/utils/progress-evaluation.helper.ts) (Đánh giá hiệu suất nhân sự và sinh nhận xét tiến độ công việc, lộ trình, luồng Kanban)
  * Components:
    * [code/frontend/src/components/common/progress-remark-strip.tsx](file:///d:/project-htqlcv/code/frontend/src/components/common/progress-remark-strip.tsx) (Thanh nhận xét tiến độ chuẩn B2B phong cách tối giản)
    * [code/frontend/src/components/features/reports/project-members-nested-report.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/reports/project-members-nested-report.tsx) (Bảng con mở rộng nhận xét thành viên theo từng dự án)
    * [code/frontend/src/components/features/reports/project-member-progress-chart.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/reports/project-member-progress-chart.tsx) (Biểu đồ trực quan hóa tiến độ làm việc từng thành viên: Recharts horizontal stacked bar chart, cards grid, data table, bộ lọc sắp xếp và tooltip chi tiết)
  * Pages: [code/frontend/src/pages/reports/reports-page.tsx](file:///d:/project-htqlcv/code/frontend/src/pages/reports/reports-page.tsx) (Trực quan hóa mức độ ưu tiên, danh sách quá hạn, bảng con mở rộng thành viên), [code/frontend/src/pages/dashboard/dashboard-page.tsx](file:///d:/project-htqlcv/code/frontend/src/pages/dashboard/dashboard-page.tsx)
* **Dashboard & Reports phân quyền theo vai trò**:
  * `Admin`: Thống kê và báo cáo toàn hệ thống (tổng user, tổng dự án, phân bố công việc toàn công ty, tài nguyên, hiệu suất nhân sự).
  * `PM`: Thống kê và báo cáo tiến độ các dự án phụ trách, phân bố độ ưu tiên/trạng thái task, tỷ lệ hoàn thành đúng hạn của thành viên, yêu cầu gia hạn đang chờ.
  * `Member`: Thống kê việc được giao (TODO, In Progress, Overdue), deadline sắp tới.

---

### Module 6: Đa Ngôn Ngữ Song Ngữ Anh - Việt (Internationalization - i18n)

```mermaid
graph TD
    subgraph I18N_Core [Core i18n Engine]
        CFG[i18n/index.ts - i18next & react-i18next]
        TYPES[i18n/types.ts - TranslationSchema]
        VI[locales/vi/ - 14 namespaces]
        EN[locales/en/ - 14 namespaces]
    end

    subgraph Sync_Layer [Đồng Bộ Hệ Thống]
        LOCAL_STORAGE[(localStorage: app_language)]
        AXIOS[lib/axios.ts - Accept-Language Header]
        DAYJS[dayjs.locale vi / en]
        ANTD[App.tsx - ConfigProvider locale viVN / enUS]
    end

    subgraph UI_Integration [Giao Diện & Component]
        SWITCHER[LanguageSwitcher.tsx - Dropdown Vi/En]
        LAYOUTS[MainLayout.tsx, AuthLayout.tsx]
        ALL_PAGES[Toàn bộ 11 Modules / Pages / Modals / Tables]
    end

    VI --> TYPES
    EN --> TYPES
    TYPES --> CFG
    CFG <--> LOCAL_STORAGE
    CFG --> AXIOS
    CFG --> DAYJS
    CFG --> ANTD
    CFG <--> SWITCHER
    SWITCHER --> LAYOUTS
    CFG --> ALL_PAGES
```

* **Frontend Files**:
  * Cấu hình & Types: [code/frontend/src/i18n/index.ts](file:///d:/project-htqlcv/code/frontend/src/i18n/index.ts), [code/frontend/src/i18n/types.ts](file:///d:/project-htqlcv/code/frontend/src/i18n/types.ts)
  * Từ điển Tiếng Việt (`code/frontend/src/i18n/locales/vi/`): `common.ts`, `nav.ts`, `auth.ts`, `dashboard.ts`, `projects.ts`, `tasks.ts`, `users.ts`, `extensions.ts`, `roadmap.ts`, `reports.ts`, `notifications.ts`, `activity.ts`, `profile.ts`, `evaluation.ts` (Roadmap sidebar là "Lộ trình", các alias root: `dashboard`, `projects`, `home`, `common.delete`, `common.cancel`...)
  * Từ điển Tiếng Anh (`code/frontend/src/i18n/locales/en/`): 14 namespaces đồng bộ 100% key với tiếng Việt (Roadmap sidebar là "Roadmap").
  * Helpers hỗ trợ:
    * [code/frontend/src/utils/notification-helper.ts](file:///d:/project-htqlcv/code/frontend/src/utils/notification-helper.ts) (`localizeNotification`: tự động dịch tiêu đề và nội dung thông báo sang Tiếng Anh linh hoạt).
    * [code/frontend/src/utils/progress-evaluation.helper.ts](file:///d:/project-htqlcv/code/frontend/src/utils/progress-evaluation.helper.ts) (`getMemberProgressRemark`: tự động nhận xét tiến độ thành viên song ngữ Anh - Việt).
  * Components: [code/frontend/src/components/common/language-switcher.tsx](file:///d:/project-htqlcv/code/frontend/src/components/common/language-switcher.tsx) (Tích hợp tại Header MainLayout và góc trên AuthLayout)
  * Tích hợp đồng bộ: [code/frontend/src/App.tsx](file:///d:/project-htqlcv/code/frontend/src/App.tsx) (AntD ConfigProvider + dayjs locale), [code/frontend/src/lib/axios.ts](file:///d:/project-htqlcv/code/frontend/src/lib/axios.ts) (Tự động đính kèm `Accept-Language: vi|en` trong mọi HTTP request lên Backend).
* **Quy tắc cốt lõi**:
  * Chuyển đổi tức thì không cần reload trang web, lưu cache vào `localStorage` key `app_language`.
  * Type-safe 100%: Từ điển `en` phải tuân theo cấu trúc `TranslationSchema = typeof vi`.
  * Tuyệt đối không để chuỗi tiếng Việt hardcoded trên toàn bộ giao diện; tuân thủ triệt để Rule 04 (không icon AI trang trí trong input, không nhãn `(option)`, giữ nguyên dấu sao đỏ `*`).

---

## 3. Bảng Tra Cứu Nhanh End-to-End (Traceability Matrix)

| Chức năng / Luồng | Entity Backend | Endpoint REST | Socket Event | Frontend Service | UI Component / Page |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Đa ngôn ngữ song ngữ (i18n)** | - | Header `Accept-Language` | - | `i18n/index.ts` | `LanguageSwitcher.tsx`<br>`App.tsx`<br>`MainLayout.tsx`<br>`AuthLayout.tsx` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Đăng nhập** | `User` | `POST /auth/login` | - | `auth.service.ts` | `LoginPage.tsx` |
| **Quên/Đặt lại mật khẩu** | `User` | `POST /auth/forgot-password`<br>`POST /auth/reset-password` | - | `auth.service.ts` | `ForgotPasswordPage.tsx`<br>`ResetPasswordPage.tsx` |
| **Quản lý người dùng** | `User` | `GET/POST /users`<br>`PATCH /users/:id` | - | `user.service.ts` | `UserManagementPage.tsx` |
| **Hồ sơ & Đổi MK** | `User` | `GET /users/profile`<br>`PATCH /users/profile`<br>`POST /auth/change-password` | - | `user.service.ts`<br>`auth.service.ts` | `ProfilePage.tsx`<br>`ChangePasswordPage.tsx` |
| **Danh sách dự án** | `Project`, `ProjectMember` | `GET/POST /projects` | - | `project.service.ts` | `ProjectsPage.tsx`<br>`ProjectCard.tsx` |
| **Chi tiết & Thành viên dự án** | `Project`, `ProjectMember` | `GET /projects/:id`<br>`POST /projects/:id/members`<br>`GET /users/:id` | - | `project.service.ts`<br>`user.service.ts` | `ProjectDetailPage.tsx`<br>`MemberDetailModal.tsx`<br>`ProgressRemarkStrip.tsx` |
| **Quản lý Task / Kanban** | `Task` | `GET/POST /tasks`<br>`PATCH /tasks/:id` | `task:status-changed`<br>`task:assigned` | `task.service.ts` | `TasksPage.tsx`<br>`KanbanBoard.tsx`<br>`TaskListTable.tsx` |
| **Bình luận Task** | `TaskComment` | `GET/POST /tasks/:id/comments`<br>`DELETE /comments/:id` | `comment:created`<br>`comment:deleted` | `comment.service.ts` | `TaskDetailModal.tsx`<br>`CommentSection.tsx` |
| **Xin & Duyệt gia hạn** | `DeadlineExtension`, `Task` | `GET /deadline-extensions`<br>`GET /my/deadline-extensions`<br>`GET /projects/:projectId/deadline-extensions`<br>`PATCH /deadline-extensions/:id/review` | `deadline:requested`<br>`deadline:responded` | `extension.service.ts` | `DeadlineExtensionsPage.tsx`<br>`ReviewExtensionModal.tsx`<br>`ProjectDetailPage.tsx` |
| **Tài liệu dự án** | `ProjectFile` | `GET/POST /projects/:projectId/files`<br>`GET /projects/:projectId/files/:fileId/download`<br>`DELETE /projects/:projectId/files/:fileId` | - | `document.service.ts` | `ProjectDocumentsTab.tsx`<br>`ProjectDetailPage.tsx` |
| **Lộ trình dự án (Roadmap 1-1)** | `Roadmap` | `GET/POST /projects/:projectId/roadmaps`<br>`PATCH /roadmaps/:id`<br>`DELETE /roadmaps/:id` | - | `roadmap.service.ts` | `RoadmapOverviewPage.tsx`<br>`ProjectRoadmapTab.tsx` |
| **Cột mốc dự án (Milestones)** | `Milestone` | `GET/POST /projects/:projectId/milestones`<br>`PATCH /milestones/:id`<br>`DELETE /milestones/:id` | - | `milestone.service.ts` | `ProjectRoadmapTab.tsx`<br>`MilestoneDetailDrawer.tsx`<br>`MilestoneFormModal.tsx` |
| **Chuông & Trang thông báo** | `Notification` | `GET /notifications`<br>`GET /notifications/unread-count`<br>`POST /notifications/broadcast`<br>`GET /notifications/broadcast/history`<br>`PATCH /notifications/:id/read`<br>`PATCH /notifications/read-all`<br>`DELETE /notifications/:id` | `notification:new` | `notification.service.ts` | `NotificationBell.tsx`<br>`NotificationsPage.tsx`<br>`BroadcastModal.tsx`<br>`MainLayout.tsx` |
| **Nhật ký hoạt động toàn hệ thống** | `ActivityLog` | `GET /activity-logs`<br>`GET /activity-logs/project/:projectId` | - | `activity-log.service.ts` | `ActivityLogsPage.tsx`<br>`ProjectActivityTab.tsx` |
| **Bảng điều khiển (Dashboard)** | Tổng hợp từ DB | `GET /dashboard/overview` | `task:status_changed`<br>`deadline:requested` | `dashboard.service.ts` | `DashboardPage.tsx`<br>`AdminDashboardView.tsx`<br>`PmDashboardView.tsx`<br>`MemberDashboardView.tsx`<br>`MainLayout.tsx` |
| **Báo cáo & Thống kê** | `Project`, `Task`, `User`, `ProjectMember` | `GET /reports/summary`<br>`GET /reports/tasks-distribution`<br>`GET /reports/completion-trend`<br>`GET /reports/member-performance`<br>`GET /reports/project-progress` | - | `report.service.ts` | `ReportsPage.tsx`<br>`ProjectMembersNestedReport.tsx`<br>`ProjectMemberProgressChart.tsx`<br>`MainLayout.tsx` |

---

## 4. Hướng Dẫn Truy Vết (Traceability Guide Khi Fix Bug / Code Mới)

### Khi Thêm / Sửa một trường dữ liệu (Ví dụ thêm `priority` vào Task):
1. **Database / Entity**: Thêm cột trong `task.entity.ts`.
2. **DTO Backend**: Thêm field + validation decorators vào `create-task.dto.ts` và `update-task.dto.ts`.
3. **Backend Service**: Cập nhật logic xử lý trong `tasks.service.ts` nếu có rule nghiệp vụ.
4. **Backend Controller**: Đảm bảo Swagger decorator `@ApiProperty()` cập nhật.
5. **Frontend Type**: Thêm thuộc tính vào interface `ITask` trong `task.types.ts`.
6. **Frontend Service**: Kiểm tra payload request trong `task.service.ts`.
7. **Frontend UI**: Thêm ô chọn trong `TaskModal.tsx` và cột/tag trong `TasksPage.tsx` / `KanbanBoard.tsx`.
8. **Kiểm tra chất lượng**: Chạy `npm run lint` & `npm run build` trên cả 2 repo.
9. **Cập nhật Code Graph**: Cập nhật file này nếu có thêm endpoint hoặc component mới.

### Khi Fix Lỗi Giao Diện / Lỗi API:
1. Xác định UI Component đang gặp lỗi $\rightarrow$ Tra cột **Frontend Service** trong bảng mục 3.
2. Tra tiếp sang cột **Endpoint REST** để biết Controller nào tiếp nhận.
3. Tra từ Controller sang **Service & Entity** để kiểm tra câu lệnh truy vấn và ràng buộc dữ liệu.
4. Sửa đúng điểm lỗi mà không làm phá vỡ các mắt xích phụ thuộc.

---

## 5. Quy Tắc Bắt Buộc Duy Trì Cho AI Agent

* **Tự động đọc**: Khi nhận bất kỳ yêu cầu code chức năng mới hoặc fix bug, Agent phải đọc qua bảng Code Graph tại file này để định vị toàn bộ các file liên quan trước khi chỉnh sửa.
* **Tự động đồng bộ**: Khi Agent tạo thêm Entity, Endpoint, Service, hoặc Page mới, Agent **bắt buộc phải cập nhật file này** tương ứng trước khi báo hoàn thành nhiệm vụ.
