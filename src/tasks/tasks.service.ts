import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectDrizzle } from '@nestjs/drizzle';
import { lt } from 'drizzle-orm';
import { otps } from '../database/schema/otp.schema.js';
import { passwordResets } from '../database/schema/password-reset.schema.js';
import { sessions } from '../database/schema/sessions.schema.js';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { relations } from '../database/relations.js';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(@InjectDrizzle() private readonly db: NodePgDatabase<typeof relations>) {}

  // هر 10 دقیقه اجرا می‌شود
  @Cron(CronExpression.EVERY_10_MINUTES)
  async cleanupExpiredAuthRecords() {
    const now = new Date();

    const [otpDeleted, resetDeleted, sessionDeleted] = await Promise.all([
      this.db.delete(otps).where(lt(otps.expiresAt, now)).returning({ id: otps.id }),

      this.db.delete(passwordResets).where(lt(passwordResets.expiresAt, now)).returning({ id: passwordResets.id }),

      this.db.delete(sessions).where(lt(sessions.expiresAt, now)).returning({ id: sessions.id }),
    ]);

    const otpCount = otpDeleted.length;
    const resetCount = resetDeleted.length;
    const sessionCount = sessionDeleted.length;

    if (otpCount || resetCount || sessionCount) {
      this.logger.log(
        `Cleaned up ${otpCount} expired OTPs, ` +
          `${resetCount} expired password resets, and ` +
          `${sessionCount} expired sessions`,
      );
    }
  }
}
