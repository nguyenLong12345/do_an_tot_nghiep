import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(EventsGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const authHeader = client.handshake.headers?.authorization;
      const token =
        client.handshake.auth?.token ||
        (authHeader && typeof authHeader === 'string'
          ? authHeader.replace(/^Bearer\s+/i, '')
          : null) ||
        (client.handshake.query?.token as string);

      if (token) {
        const payload = this.jwtService.verify(token);
        client.data.user = payload;
        const userId = payload.id || payload.sub;
        if (userId) {
          await client.join(`user_${userId}`);
        }
      }
      this.logger.log(`Client connected: ${client.id}`);
    } catch {
      this.logger.debug(`Client connection without valid token: ${client.id}`);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join_task')
  async handleJoinTask(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { taskId: number },
  ) {
    if (data?.taskId) {
      await client.join(`task_${data.taskId}`);
      this.logger.debug(`Socket ${client.id} joined task_${data.taskId}`);
      return { success: true, room: `task_${data.taskId}` };
    }
  }

  @SubscribeMessage('leave_task')
  async handleLeaveTask(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { taskId: number },
  ) {
    if (data?.taskId) {
      await client.leave(`task_${data.taskId}`);
      this.logger.debug(`Socket ${client.id} left task_${data.taskId}`);
      return { success: true, room: `task_${data.taskId}` };
    }
  }

  @SubscribeMessage('join_project')
  async handleJoinProject(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { projectId: number },
  ) {
    if (data?.projectId) {
      await client.join(`project_${data.projectId}`);
      this.logger.debug(`Socket ${client.id} joined project_${data.projectId}`);
      return { success: true, room: `project_${data.projectId}` };
    }
  }

  @SubscribeMessage('leave_project')
  async handleLeaveProject(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { projectId: number },
  ) {
    if (data?.projectId) {
      await client.leave(`project_${data.projectId}`);
      this.logger.debug(`Socket ${client.id} left project_${data.projectId}`);
      return { success: true, room: `project_${data.projectId}` };
    }
  }

  /**
   * Phát sự kiện tới các socket đang mở phòng của Task này
   */
  emitToTask(taskId: number, event: string, data: unknown) {
    if (this.server) {
      this.server.to(`task_${taskId}`).emit(event, data);
    }
  }

  /**
   * Phát sự kiện tới các socket trong toàn bộ dự án
   */
  emitToProject(projectId: number, event: string, data: unknown) {
    if (this.server) {
      this.server.to(`project_${projectId}`).emit(event, data);
    }
  }

  /**
   * Phát sự kiện trực tiếp tới cá nhân User
   */
  emitToUser(userId: number, event: string, data: unknown) {
    if (this.server) {
      this.server.to(`user_${userId}`).emit(event, data);
    }
  }
}
