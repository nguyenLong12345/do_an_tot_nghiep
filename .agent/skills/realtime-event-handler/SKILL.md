---
name: realtime-event-handler
description: >-
  Use this skill when implementing, updating, or debugging realtime events with Socket.IO,
  such as task status updates, notifications, comments, or deadline extension requests.
---

# Realtime Event Handler Runbook (Socket.IO)

Runbook này hướng dẫn cách kết nối, phát tín hiệu (emit) và xử lý sự kiện realtime giữa NestJS Gateway và Frontend ReactJS.

---

## 1. Nguyên Tắc Cốt Lõi

* **Không dùng Socket.IO thay thế REST API**: REST API vẫn là phương thức chính cho các thao tác CRUD và bảo mật dữ liệu.
* **Socket.IO chỉ phục vụ phát tín hiệu cập nhật tức thì**:
  * Trạng thái Task thay đổi trên Kanban Board.
  * Có Notification mới gửi đến người dùng.
  * Có yêu cầu gia hạn deadline mới hoặc yêu cầu được phê duyệt.
  * Có Comment mới trong Task.
* **Phân luồng Room chính xác**: Không broadcast dữ liệu bảo mật tới toàn bộ socket server. Người dùng chỉ tham gia room dự án mà họ là thành viên hoặc room cá nhân (`user_<userId>`).

---

## 2. Danh Mục Event Names Chuẩn

| Tên Event | Chiều phát | Mục đích |
| :--- | :--- | :--- |
| `task:status-changed` | Backend $\rightarrow$ Frontend | Cập nhật vị trí task trên Kanban board realtime |
| `task:assigned` | Backend $\rightarrow$ Frontend | Thông báo thành viên được giao task mới |
| `notification:new` | Backend $\rightarrow$ Frontend | Đẩy thông báo cá nhân đến chuông thông báo |
| `deadline:requested` | Backend $\rightarrow$ Frontend | Báo cho PM/Admin có yêu cầu gia hạn deadline mới |
| `deadline:responded` | Backend $\rightarrow$ Frontend | Báo cho Member biết yêu cầu đã được duyệt / từ chối |
| `comment:created` | Backend $\rightarrow$ Frontend | Hiển thị ngay bình luận mới trong popup chi tiết task |
| `comment:replied` | Backend $\rightarrow$ Frontend | Hiển thị phản hồi bình luận phân cấp realtime |
| `comment:deleted` | Backend $\rightarrow$ Frontend | Xóa bình luận khỏi danh sách realtime khi người dùng hoặc PM/Admin xóa |

---

## 3. Các Bước Triển Khai

### Bước 1: Xây Dựng Socket.IO Gateway ở Backend
1. Tạo Gateway tại `code/backend/src/modules/notifications/` hoặc module liên quan:
   ```typescript
   @WebSocketGateway({
     cors: { origin: '*' },
     namespace: '/events',
   })
   export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
     @WebSocketServer()
     server: Server;
     
     // Quản lý join room theo user hoặc project
     handleConnection(client: Socket) {
       // Xác thực JWT token từ client handshake query/auth
     }
   }
   ```
2. Cung cấp hàm gửi thông báo đến một user cụ thể:
   ```typescript
   sendToUser(userId: string, event: string, data: unknown) {
     this.server.to(`user_${userId}`).emit(event, data);
   }
   ```
3. Cung cấp hàm gửi thông báo đến các thành viên trong project:
   ```typescript
   sendToProject(projectId: string, event: string, data: unknown) {
     this.server.to(`project_${projectId}`).emit(event, data);
   }
   ```

### Bước 2: Gọi Gateway Từ Service Nghiệp Vụ
Khi một hành động nghiệp vụ hoàn tất (ví dụ trong `tasks.service.ts`):
1. Lưu thay đổi vào CSDL.
2. Ghi một bản ghi vào bảng `Notification` (nếu cần thông báo cá nhân).
3. Ghi một bản ghi vào bảng `ActivityLog` (để ghi vết lịch sử).
4. Gọi `eventsGateway.sendToUser(...)` hoặc `eventsGateway.sendToProject(...)` để đẩy event realtime.

### Bước 3: Lắng Nghe và Xử Lý ở Frontend ReactJS
1. Sử dụng custom hook `useSocket` để kết nối và lắng nghe sự kiện.
2. Khi nhận được event:
   * **Kanban Board**: Cập nhật trực tiếp mảng tasks trong state để thẻ tự động nhảy sang cột mới mà không giật màn hình hoặc reload trang.
   * **Notification**: Tăng số đếm badge chưa đọc trên thanh Header và hiển thị popup `notification.info()` của Ant Design.
3. Luôn dọn dẹp listeners trong hàm cleanup của `useEffect` (`socket.off(eventName)`).

### Bước 4: Cập Nhật Code Graph
Sau khi thêm hoặc điều chỉnh sự kiện Socket.IO mới, cập nhật tên event, chiều phát và component tiếp nhận tương ứng vào [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md).

