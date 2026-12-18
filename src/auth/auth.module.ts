import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { UsersModule } from '../users/users.module.js';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from '../common/strategies/jwt.strategy.js';
import { ConfigService } from '@nestjs/config';
import { MailModule } from '../mail/mail.module.js';
import { SessionModule } from '../session/session.module.js';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],

      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow('JWT_SECRET'),
        signOptions: { expiresIn: `${Number(config.getOrThrow('JWT_ACCESS_TTL_MINUTES'))}m` },
      }),
    }),

    PassportModule,
    MailModule,

    SessionModule,
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
})
export class AuthModule {}
