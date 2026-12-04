import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { UsersModule } from './users/users.module.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from './auth/auth.module.js';
import { RoomsModule } from './rooms/rooms.module.js';
import { ReservationsModule } from './reservations/reservations.module.js';
import { MailModule } from './mail/mail.module.js';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ImagekitModule } from './imagekit/imagekit.module.js';
import { ScheduleModule } from '@nestjs/schedule';
import { TasksModule } from './tasks/tasks.module.js';
import { SessionModule } from './session/session.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    ScheduleModule.forRoot(),

    ThrottlerModule.forRootAsync({
      inject: [ConfigService],

      useFactory: (config: ConfigService) => ({
        throttlers: [{ ttl: 60_000, limit: 15 }],
        skipIf: () => config.get('NODE_ENV') === 'development',
      }),
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],

      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.getOrThrow('HOST_DB'),
        port: Number(config.getOrThrow('PORT_DB')),
        username: config.getOrThrow('USERNAME_DB'),
        password: config.getOrThrow('PASSWORD_DB'),
        database: config.getOrThrow('DATABASE_DB'),
        entities: [import.meta.dirname + '/**/*.entity{.ts,.js}'],
        synchronize: config.get('NODE_ENV') === 'development',
      }),
    }),

    MailModule,
    AuthModule,
    RoomsModule,
    UsersModule,
    ImagekitModule,
    ReservationsModule,
    TasksModule,
    SessionModule,
  ],

  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {}
}
