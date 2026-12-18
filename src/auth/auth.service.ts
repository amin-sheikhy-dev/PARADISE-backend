import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { SignUpDto } from './dto/signup.dto.js';
import { UsersService } from '../users/users.service.js';
import { SignInDto } from './dto/signin.dto.js';
import { createHash, randomBytes, randomInt } from 'crypto';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { MailService } from '../mail/mail.service.js';
import { ConfigService } from '@nestjs/config';
import { SessionService } from '../session/session.service.js';
import { AuthenticatedUser } from '../common/strategies/jwt.strategy.js';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { otps } from '../database/schema/otp.schema.js';
import { passwordResets } from '../database/schema/password-reset.schema.js';
import { relations } from '../database/relations.js';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { sessions } from '../database/schema/sessions.schema.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof relations>,
    private readonly sessionService: SessionService,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private getJwtToken({ id, email, role }: AuthenticatedUser) {
    if (!id || !role || !email) {
      throw new Error('getJwtToken: user object is missing required fields (id, email, role)');
    }

    return this.jwtService.sign({ sub: id, email: email, role: role });
  }

  async signup({ email, password }: SignUpDto) {
    if (await this.usersService.existsByEmail(email)) {
      throw new BadRequestException('email already exists');
    }

    const code: string = String(randomInt(0, 10_000)).padStart(4, '0');
    const passwordHash = await argon2.hash(password);
    const codeHash = await argon2.hash(code);
    const expiresAt = new Date(Date.now() + Number(this.config.getOrThrow('OTP_TTL_MINUTES')) * 60 * 1000);

    await this.db
      .insert(otps)
      .values({ email, passwordHash, codeHash, expiresAt, attempts: 0 })
      .onConflictDoUpdate({
        target: otps.email,
        set: { passwordHash, codeHash, expiresAt, attempts: 0 },
      });

    this.config.getOrThrow('NODE_ENV') === 'development'
      ? console.log(`${code} | ${email}`)
      : await this.mailService.sendOtp(email, code);

    return { message: 'verification code sent' };
  }

  async verifyEmail({ email, code }: VerifyEmailDto) {
    const [otp] = await this.db.select().from(otps).where(eq(otps.email, email)).limit(1);

    if (!otp || otp.expiresAt < new Date() || otp.attempts >= Number(this.config.getOrThrow('OTP_MAX_ATTEMPTS'))) {
      throw new BadRequestException('invalid or expired code');
    }

    if (!(await argon2.verify(otp.codeHash, code))) {
      await this.db
        .update(otps)
        .set({ attempts: sql`${otps.attempts} + 1` })
        .where(eq(otps.email, email));

      throw new BadRequestException('invalid or expired code');
    }

    const user = await this.usersService.createVerified(email, otp.passwordHash);
    await this.db.delete(otps).where(eq(otps.email, email));

    return {
      accessToken: this.getJwtToken(user),
      refreshToken: await this.sessionService.createToken(user.id),
    };
  }

  async signin({ email, password }: SignInDto) {
    const user = await this.usersService.findByEmailWithPassword(email);

    const dummyHash = '$argon2id$v=19$m=65536,t=3,p=4$5T/VnEOdlSgxc9ytwP8pdw$GWqzGEjy5oRwRJGcgV9KDK7OvPzL8EaFNEZ2/hebZ2A';
    const passwordMatches: boolean = await argon2.verify(user?.password ?? dummyHash, password);

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('invalid credentials');
    }

    return {
      accessToken: this.getJwtToken(user),
      refreshToken: await this.sessionService.createToken(user.id),
    };
  }

  async refresh(refreshToken: string) {
    const session = await this.sessionService.getSessionByToken(refreshToken);

    const user = await this.usersService.findById(session.userId);

    if (!user) {
      throw new UnauthorizedException('invalid refresh token');
    }

    return await this.db.transaction(async (tx) => {
      const revoked = await tx
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(and(eq(sessions.id, session.id), isNull(sessions.revokedAt)))
        .returning({ id: sessions.id });

      if (revoked.length === 0) {
        throw new UnauthorizedException('refresh token already used');
      }

      const newRefreshToken = await this.sessionService.createToken(user.id, session.familyId);

      return {
        accessToken: this.getJwtToken(user),
        refreshToken: newRefreshToken,
      };
    });
  }

  async signout(refreshToken: string) {
    await this.sessionService.revokeSessionByToken(refreshToken);

    return { message: 'signout successfully' };
  }

  async forgotPassword(email: string) {
    const message = { message: 'if this email is registered, a reset link has been sent' };

    if (!(await this.usersService.existsByEmail(email))) {
      return message;
    }

    const resetToken = randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(resetToken);
    const expiresAt = new Date(Date.now() + Number(this.config.getOrThrow('PASSWORD_RESET_TTL_MINUTES')) * 60 * 1000);

    await this.db.insert(passwordResets).values({ email, tokenHash, expiresAt }).onConflictDoUpdate({
      target: passwordResets.email,
      set: { tokenHash, expiresAt },
    });

    const link = `${this.config.getOrThrow('FRONTEND_URL')}${this.config.getOrThrow('PASSWORD_RESET_PATH')}?token=${resetToken}`;

    this.config.getOrThrow('NODE_ENV') === 'development'
      ? console.log(`Password reset link: ${link}`)
      : await this.mailService.sendPasswordReset(email, link);

    return message;
  }

  async resetPassword(resetToken: string, newPassword: string) {
    const tokenHash = this.hashToken(resetToken);

    const [passwordReset] = await this.db.select().from(passwordResets).where(eq(passwordResets.tokenHash, tokenHash)).limit(1);

    if (!passwordReset || passwordReset.expiresAt < new Date()) {
      throw new BadRequestException('invalid or expired link');
    }

    const user = await this.usersService.findByEmail(passwordReset.email);

    if (!user) {
      throw new BadRequestException('invalid or expired link');
    }

    await this.usersService.updateUserHashedPassword(user.id, await argon2.hash(newPassword));

    await this.sessionService.revokeAllSessionsByUserId(user.id);

    await this.db.delete(passwordResets).where(eq(passwordResets.id, passwordReset.id));

    return { message: 'password updated' };
  }
}
