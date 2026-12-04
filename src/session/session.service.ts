import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Session } from './entities/session.entity.js';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { IsNull, Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(Session) private readonly sessionRepo: Repository<Session>,
    private readonly config: ConfigService,
  ) {}

  private getToken() {
    return randomBytes(32).toString('hex');
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async getSessionByToken(refreshToken: string) {
    const session = await this.sessionRepo.findOneBy({ tokenHash: this.hashToken(refreshToken) });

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

  revokeAllSessionsByUserId(userId: string) {
    return this.sessionRepo.update({ userId: userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  revokeSessionById(id: string) {
    return this.sessionRepo.update({ id: id, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  revokeSessionByFamilyId(familyId: string) {
    return this.sessionRepo.update({ familyId: familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  revokeSessionByToken(token: string) {
    return this.sessionRepo.update({ tokenHash: this.hashToken(token), revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  async createToken(userId: string, familyId?: string) {
    const TTL = Number(this.config.getOrThrow('REFRESH_TOKEN_TTL_DAYS')) * 24 * 60 * 60 * 1000;

    const refreshToken = this.getToken();

    await this.sessionRepo.save({
      userId: userId,
      familyId: familyId || randomUUID(),
      tokenHash: this.hashToken(refreshToken),
      expiresAt: new Date(Date.now() + TTL),
      revokedAt: null,
    });

    return refreshToken;
  }
}
