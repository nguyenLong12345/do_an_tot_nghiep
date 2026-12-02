import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleAsyncOptions, TypeOrmModuleOptions } from '@nestjs/typeorm';

export const typeOrmAsyncConfig: TypeOrmModuleAsyncOptions = {
  inject: [ConfigService],
  useFactory: (configService: ConfigService): TypeOrmModuleOptions => {
    return {
      type: 'mysql',
      host: configService.get<string>('app.database.host'),
      port: configService.get<number>('app.database.port'),
      username: configService.get<string>('app.database.username'),
      password: configService.get<string>('app.database.password'),
      database: configService.get<string>('app.database.database'),
      entities: [__dirname + '/../**/*.entity{.ts,.js}'],
      synchronize: configService.get<boolean>('app.database.synchronize'),
      logging: configService.get<boolean>('app.database.logging'),
      autoLoadEntities: true,
      charset: 'utf8mb4_unicode_ci',
      timezone: configService.get<string>('app.database.timezone') || '+07:00',
    };
  },
};
