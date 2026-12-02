import { registerAs } from '@nestjs/config';
import { SYSTEM_CONSTANTS } from '../common/constants/system.constant';

const DEFAULT_DB_PORT = 3306;
const DEFAULT_MAIL_PORT = 587;

export default registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: process.env.PORT ? Number.parseInt(process.env.PORT, 10) : SYSTEM_CONSTANTS.DEFAULT_PORT,
  apiPrefix: process.env.API_PREFIX || SYSTEM_CONSTANTS.API_PREFIX,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwt: {
    secret: process.env.JWT_SECRET || 'default_jwt_secret_dev_key',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT ? Number.parseInt(process.env.DB_PORT, 10) : DEFAULT_DB_PORT,
    username: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_DATABASE || 'htqlcv_db',
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
    logging: process.env.DB_LOGGING === 'true',
    timezone: process.env.DB_TIMEZONE || '+07:00',
  },
  mail: {
    host: process.env.MAIL_HOST || 'smtp.gmail.com',
    port: process.env.MAIL_PORT ? Number.parseInt(process.env.MAIL_PORT, 10) : DEFAULT_MAIL_PORT,
    user: process.env.MAIL_USER || '',
    pass: process.env.MAIL_PASS || '',
    from: process.env.MAIL_FROM || 'HTQLCV Support <no-reply@htqlcv.com>',
  },
}));
