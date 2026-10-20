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
  * Tạo user mới: Mật khẩu mặc định là `123456`.
  * Upload avatar: Lưu tại `uploads/avatars/`, xóa avatar cũ khi update.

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
  * DTO: `code/backend/src/modules/projects/dto/`, `code/backend/src/modules/project-members/dto/`
  * Services: `code/backend/src/modules/projects/projects.service.ts`, `code/backend/src/modules/project-members/project-members.service.ts`
  * Controllers: `code/backend/src/modules/projects/projects.controller.ts`, `code/backend/src/modules/project-members/project-members.controller.ts`
* **Frontend Files**:
  * Service: [code/frontend/src/services/project.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/project.service.ts)
  * Pages: `code/frontend/src/pages/projects/projects-page.tsx`, `code/frontend/src/pages/projects/project-detail-page.tsx`
  * Components: `code/frontend/src/components/features/projects/`
* **Quy tắc cốt lõi**:
  * Không thêm Admin vào `ProjectMember` (Admin mặc định toàn quyền).
  * Tự động gán vai trò: Add user có system role PM $\rightarrow$ gán `LEAD`; Add user có system role Member $\rightarrow$ gán `MEMBER`.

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
    * Task: [code/backend/src/modules/tasks/entities/task.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/tasks/entities/task.entity.ts)
    * TaskComment: [code/backend/src/modules/task-comments/entities/task-comment.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/task-comments/entities/task-comment.entity.ts)
    * DeadlineExtension: [code/backend/src/modules/deadline-extensions/entities/deadline-extension.entity.ts](file:///d:/project-htqlcv/code/backend/src/modules/deadline-extensions/entities/deadline-extension.entity.ts)
  * DTO: `code/backend/src/modules/tasks/dto/`, `code/backend/src/modules/task-comments/dto/`, `code/backend/src/modules/deadline-extensions/dto/`
  * Services: `code/backend/src/modules/tasks/tasks.service.ts`, `code/backend/src/modules/task-comments/task-comments.service.ts`, `code/backend/src/modules/deadline-extensions/deadline-extensions.service.ts`
  * Controllers: `code/backend/src/modules/tasks/tasks.controller.ts`, `code/backend/src/modules/task-comments/task-comments.controller.ts`, `code/backend/src/modules/deadline-extensions/deadline-extensions.controller.ts`
  * Gateway: [code/backend/src/modules/events/events.gateway.ts](file:///d:/project-htqlcv/code/backend/src/modules/events/events.gateway.ts)
* **Frontend Files**:
  * Services: [code/frontend/src/services/task.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/task.service.ts), [code/frontend/src/services/comment.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/comment.service.ts), [code/frontend/src/services/extension.service.ts](file:///d:/project-htqlcv/code/frontend/src/services/extension.service.ts)
  * Pages: `code/frontend/src/pages/tasks/tasks-page.tsx`, `code/frontend/src/pages/projects/project-detail-page.tsx`
  * Components: `code/frontend/src/components/features/tasks/`, `code/frontend/src/components/features/comments/`, `code/frontend/src/components/features/extensions/`
* **Quy tắc cốt lõi**:
  * Tuyệt đối không giao việc cho Admin (`Cannot assign task to Admin`).
  * Ẩn mã ID thô (`#id`, mã task); Cột thời hạn task chỉ hiển thị `dueDate`.
  * Form không có `(option)` / `(Tùy chọn)` (`requiredMark={false}`).
  * Phân quyền gia hạn: `LEAD` không được xin gia hạn cho task của chính mình (LEAD trực tiếp sửa task); chỉ Admin và LEAD chính mới được duyệt/từ chối gia hạn.
  * Phân quyền comment: Admin và LEAD chính có quyền xóa comment bất kỳ; Member chỉ được xóa comment của mình.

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
  * Components:
    * [code/frontend/src/components/features/roadmap/project-roadmap-tab.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/roadmap/project-roadmap-tab.tsx)
    * [code/frontend/src/components/features/roadmap/roadmap-form-modal.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/roadmap/roadmap-form-modal.tsx)
    * [code/frontend/src/components/features/roadmap/milestone-form-modal.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/roadmap/milestone-form-modal.tsx)
    * [code/frontend/src/components/features/roadmap/milestone-status-tag.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/roadmap/milestone-status-tag.tsx)
    * [code/frontend/src/components/features/documents/project-documents-tab.tsx](file:///d:/project-htqlcv/code/frontend/src/components/features/documents/project-documents-tab.tsx)
  * Page: [code/frontend/src/pages/projects/project-detail-page.tsx](file:///d:/project-htqlcv/code/frontend/src/pages/projects/project-detail-page.tsx)
* **Quy tắc cốt lõi**:
  * 1 Dự án có 1 Lộ trình tổng thể gồm nhiều Giai đoạn phát triển (`roadmaps`) và các Cột mốc (`milestones`).
  * Đo lường tiến độ: Tự động tính toán tỷ lệ hoàn thành công việc theo từng cột mốc (`totalTasks`, `doneTasks`, `progressPercentage`).
  * Phân quyền: Thành viên được xem (Read-only); chỉ PM quản lý dự án hoặc Admin mới có quyền tạo, sửa, xóa giai đoạn và cột mốc.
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
  * `Notification`: Lưu thông báo gửi đến từng cá nhân (đã đọc/chưa đọc, có socket realtime).
  * `ActivityLog`: Lưu vết kiểm toán hệ thống (Audit trail) gắn với dự án và hành động người dùng.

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
        I18N[i18n Providers: vi / en]
    end

    S_Dash <--> C_Dash
    C_Dash <--> P_Dash
    I18N --> P_Dash
```

* **Dashboard phân quyền theo vai trò**:
  * `Admin`: Thống kê toàn hệ thống (tổng user, tổng dự án, task quá hạn toàn công ty, tài nguyên).
  * `PM`: Thống kê tiến độ các dự án phụ trách, tỉ lệ hoàn thành task của thành viên, yêu cầu gia hạn đang chờ.
  * `Member`: Thống kê việc được giao (TODO, In Progress, Overdue), deadline sắp tới.

---

## 3. Bảng Tra Cứu Nhanh End-to-End (Traceability Matrix)

| Chức năng / Luồng | Entity Backend | Endpoint REST | Socket Event | Frontend Service | UI Component / Page |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Đăng nhập** | `User` | `POST /auth/login` | - | `auth.service.ts` | `LoginPage.tsx` |
| **Quên/Đặt lại mật khẩu** | `User` | `POST /auth/forgot-password`<br>`POST /auth/reset-password` | - | `auth.service.ts` | `ForgotPasswordPage.tsx`<br>`ResetPasswordPage.tsx` |
| **Quản lý người dùng** | `User` | `GET/POST /users`<br>`PATCH /users/:id` | - | `user.service.ts` | `UserManagementPage.tsx` |
| **Hồ sơ & Đổi MK** | `User` | `GET /users/profile`<br>`PATCH /users/profile`<br>`POST /auth/change-password` | - | `user.service.ts`<br>`auth.service.ts` | `ProfilePage.tsx`<br>`ChangePasswordPage.tsx` |
| **Danh sách dự án** | `Project`, `ProjectMember` | `GET/POST /projects` | - | `project.service.ts` | `ProjectsPage.tsx` |
| **Chi tiết & Thành viên dự án** | `Project`, `ProjectMember` | `GET /projects/:id`<br>`POST /projects/:id/members` | - | `project.service.ts` | `ProjectDetailPage.tsx` |
| **Quản lý Task / Kanban** | `Task` | `GET/POST /tasks`<br>`PATCH /tasks/:id` | `task:status-changed`<br>`task:assigned` | `task.service.ts` | `TasksPage.tsx`<br>`KanbanBoard.tsx` |
| **Bình luận Task** | `TaskComment` | `GET/POST /tasks/:id/comments`<br>`DELETE /comments/:id` | `comment:created`<br>`comment:deleted` | `comment.service.ts` | `TaskDetailModal.tsx`<br>`CommentSection.tsx` |
| **Xin & Duyệt gia hạn** | `DeadlineExtension`, `Task` | `POST /tasks/:id/extensions`<br>`PATCH /extensions/:id` | `deadline:requested`<br>`deadline:responded` | `extension.service.ts` | `ExtensionModal.tsx`<br>`ApprovalModal.tsx` |
| **Tài liệu dự án** | `ProjectFile` | `GET/POST /projects/:projectId/files`<br>`GET /projects/:projectId/files/:fileId/download`<br>`DELETE /projects/:projectId/files/:fileId` | - | `document.service.ts` | `ProjectDocumentsTab.tsx`<br>`ProjectDetailPage.tsx` |
| **Lộ trình dự án (Roadmaps)** | `Roadmap` | `GET/POST /projects/:projectId/roadmaps`<br>`PATCH /roadmaps/:id`<br>`DELETE /roadmaps/:id` | - | `roadmap.service.ts` | `ProjectRoadmapTab.tsx`<br>`RoadmapFormModal.tsx` |
| **Cột mốc dự án (Milestones)** | `Milestone` | `GET/POST /projects/:projectId/milestones`<br>`PATCH /milestones/:id`<br>`DELETE /milestones/:id` | - | `milestone.service.ts` | `ProjectRoadmapTab.tsx`<br>`MilestoneFormModal.tsx` |
| **Chuông thông báo** | `Notification` | `GET /notifications`<br>`PATCH /notifications/:id/read` | `notification:new` | `notification.service.ts` | `NotificationBell.tsx` |
| **Nhật ký hoạt động** | `ActivityLog` | `GET /activity-logs` | - | `activity.service.ts` | `ActivityTimeline.tsx` |
| **Bảng điều khiển** | Tổng hợp từ DB | `GET /dashboard/overview` | - | `dashboard.service.ts` | `DashboardPage.tsx` |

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
