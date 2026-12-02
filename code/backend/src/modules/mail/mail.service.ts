import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { SYSTEM_CONSTANTS } from '../../common/constants/system.constant';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('app.mail.host');
    const port = this.configService.get<number>('app.mail.port');
    const user = this.configService.get<string>('app.mail.user');
    const pass = this.configService.get<string>('app.mail.pass');

    if (user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === SYSTEM_CONSTANTS.SECURE_SMTP_PORT,
        auth: { user, pass },
      });
    } else {
      this.logger.warn('Chưa cấu hình thông tin gửi Email (MAIL_USER, MAIL_PASS). Email sẽ được mô phỏng log ở console.');
    }
  }

  async sendPasswordResetEmail(
    toEmail: string,
    fullName: string,
    token: string,
  ): Promise<void> {
    const clientUrl =
      this.configService.get<string>('app.clientUrl') || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password?token=${token}`;
    const from =
      this.configService.get<string>('app.mail.from') ||
      'HTQLCV Support <no-reply@htqlcv.com>';

    this.logger.log(`Yêu cầu khôi phục mật khẩu cho: ${toEmail}. Link khôi phục: ${resetUrl}`);

    if (!this.transporter) {
      return;
    }

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #1e293b; text-align: center;">Khôi Phục Mật Khẩu</h2>
        <p>Xin chào <strong>${fullName}</strong>,</p>
        <p>Hệ thống nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn trên <strong>HTQLCV Enterprise</strong>.</p>
        <p>Vui lòng bấm vào liên kết bên dưới để tiến hành đổi mật khẩu. Đường dẫn này sẽ hết hạn sau <strong>15 phút</strong>:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #1677ff; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
            Đặt Lại Mật Khẩu Ngay
          </a>
        </div>
        <p style="color: #64748b; font-size: 13px;">Nếu bạn không yêu cầu hành động này, vui lòng bỏ qua email. Mật khẩu của bạn vẫn được giữ nguyên an toàn.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 12px; text-align: center;">Hệ thống Quản lý Công việc & Dự án Doanh nghiệp - Đồ án tốt nghiệp</p>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from,
        to: toEmail,
        subject: '[HTQLCV] Yêu cầu khôi phục mật khẩu tài khoản',
        html: htmlContent,
      });
      this.logger.debug(`Đã gửi email khôi phục mật khẩu thành công tới: ${toEmail}`);
    } catch (error) {
      this.logger.error(`Lỗi khi gửi email qua SMTP: ${(error as Error).message}. Vẫn có thể dùng link debug trên.`);
    }
  }
}
