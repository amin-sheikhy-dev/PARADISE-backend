import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { ConfigService } from '@nestjs/config';
import { and, eq, isNull } from 'drizzle-orm';
import { sessions } from '../database/schema/sessions.schema.js';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { relations } from '../database/relations.js';

@Injectable()
export class SessionService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof relations>,
    private readonly config: ConfigService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async getSessionByToken(refreshToken: string) {
    const [session] = await this.db
      .select()
      .from(sessions)
      .where(eq(sessions.tokenHash, this.hashToken(refreshToken)))
      .limit(1);

    if (!session) {
      throw new UnauthorizedException('invalid refresh token');
    }

    if (session.revokedAt) {
      await this.revokeSessionByFamilyId(session.familyId);
      throw new UnauthorizedException('invalid refresh token');
    }

    if (session.expiresAt < new Date()) {
      throw new UnauthorizedException('refresh token expired');
    }

    return session;
  }

  // تعداد ردیف‌های به‌روزرسانی‌شده را برمی‌گرداند
  async revokeAllSessionsByUserId(userId: string): Promise<number> {
    const updated = await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)))
      .returning({ id: sessions.id });

    return updated.length;
  }

  // تعداد ردیف‌های به‌روزرسانی‌شده را برمی‌گرداند
  async revokeSessionById(id: string): Promise<number> {
    const updated = await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.id, id), isNull(sessions.revokedAt)))
      .returning({ id: sessions.id });

    return updated.length;
  }

  // تعداد ردیف‌های به‌روزرسانی‌شده را برمی‌گرداند
  async revokeSessionByFamilyId(familyId: string): Promise<number> {
    const updated = await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.familyId, familyId), isNull(sessions.revokedAt)))
      .returning({ id: sessions.id });

    return updated.length;
  }

  // تعداد ردیف‌های به‌روزرسانی‌شده را برمی‌گرداند
  async revokeSessionByToken(token: string): Promise<number> {
    const updated = await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.tokenHash, this.hashToken(token)), isNull(sessions.revokedAt)))
      .returning({ id: sessions.id });

    return updated.length;
  }

  async createToken(userId: string, familyId?: string) {
    const TTL = Number(this.config.getOrThrow('REFRESH_TOKEN_TTL_DAYS')) * 24 * 60 * 60 * 1000;

    const refreshToken = randomBytes(32).toString('hex');

    await this.db.insert(sessions).values({
      userId,
      familyId: familyId || randomUUID(),
      tokenHash: this.hashToken(refreshToken),
      expiresAt: new Date(Date.now() + TTL),
      revokedAt: null,
    });

    return refreshToken;
  }
}
