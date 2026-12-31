import { Module } from '@nestjs/common';
import { UsersModule } from './users/users.module.js';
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
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { relations } from './database/relations.js';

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

    DrizzleModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (configService: ConfigService) => ({
        drizzle,
        relations,

        connection: {
          host: configService.getOrThrow('HOST_DB'),
          port: Number(configService.getOrThrow('PORT_DB')),
          user: configService.getOrThrow('USERNAME_DB'),
          password: configService.getOrThrow('PASSWORD_DB'),
          database: configService.getOrThrow('DATABASE_DB'),
          ssl: true,
        },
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
export class AppModule {}
