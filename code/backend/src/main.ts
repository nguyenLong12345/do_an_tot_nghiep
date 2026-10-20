import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import * as fs from 'fs';
import { AppModule } from './app.module';
import { SYSTEM_CONSTANTS } from './common/constants/system.constant';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Đảm bảo thư mục uploads/avatars và uploads/projects luôn tồn tại
  const avatarsDir = join(process.cwd(), 'uploads', 'avatars');
  if (!fs.existsSync(avatarsDir)) {
    fs.mkdirSync(avatarsDir, { recursive: true });
  }

  const projectsDir = join(process.cwd(), 'uploads', 'projects');
  if (!fs.existsSync(projectsDir)) {
    fs.mkdirSync(projectsDir, { recursive: true });
  }

  // Phục vụ file tĩnh cho thư mục uploads/
  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('app.port') || SYSTEM_CONSTANTS.DEFAULT_PORT;
  const apiPrefix = configService.get<string>('app.apiPrefix') || SYSTEM_CONSTANTS.API_PREFIX;
  const clientUrl = configService.get<string>('app.clientUrl') || 'http://localhost:5173';

  // Cấu hình tiền tố toàn cục
  app.setGlobalPrefix(apiPrefix);

  // Cấu hình CORS
  app.enableCors({
    origin: [clientUrl],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Global Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global Filters & Interceptors
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  // Cấu hình Swagger OpenAPI
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Hệ Thống Quản Lý Công Việc & Dự Án Doanh Nghiệp API')
    .setDescription('Tài liệu API đặc tả các endpoint RESTful cho hệ thống HTQLCV')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Nhập JWT token theo format: Bearer <token>',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(SYSTEM_CONSTANTS.SWAGGER_PATH, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  await app.listen(port);
  logger.log(`Server running at: http://localhost:${port}/${apiPrefix}`);
  logger.log(`Swagger documentation: http://localhost:${port}/${SYSTEM_CONSTANTS.SWAGGER_PATH}`);
}

bootstrap();
