import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { Otp } from '../auth/entities/otp.entity.js';
import { PasswordReset } from '../auth/entities/password-reset.entity.js';
import { Session } from '../session/entities/session.entity.js';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    @InjectRepository(PasswordReset) private readonly resetRepo: Repository<PasswordReset>,
    @InjectRepository(Session) private readonly sessionRepo: Repository<Session>,
    @InjectRepository(Otp) private readonly otpRepo: Repository<Otp>,
  ) {}

  // هر 10 دقیقه اجرا میشه
  @Cron(CronExpression.EVERY_10_MINUTES)
  async cleanupExpiredAuthRecords() {
    const now = new Date();

    const [otpResult, resetResult, sessionResult] = await Promise.all([
      this.otpRepo.delete({ expiresAt: LessThan(now) }),
      this.resetRepo.delete({ expiresAt: LessThan(now) }),
      this.sessionRepo.delete({ expiresAt: LessThan(now) }),
    ]);

    if (otpResult.affected || resetResult.affected || sessionResult.affected) {
      this.logger.log(
        `Cleaned up ${otpResult.affected ?? 0} expired OTPs, ` +
          `${resetResult.affected ?? 0} expired password resets, and ` +
          `${sessionResult.affected ?? 0} expired sessions`,
      );
    }
  }
}
