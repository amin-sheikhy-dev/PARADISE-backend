import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Otp } from '../auth/entities/otp.entity.js';
import { PasswordReset } from '../auth/entities/password-reset.entity.js';
import { Session } from '../session/entities/session.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Otp, PasswordReset, Session])],
  providers: [TasksService],
})
export class TasksModule {}
