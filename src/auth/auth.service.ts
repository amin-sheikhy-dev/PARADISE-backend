import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { PasswordReset } from './entities/password-reset.entity.js';
import argon2 from 'argon2';
import { SignUpDto } from './dto/signup.dto.js';
import { UsersService } from '../users/users.service.js';
import { SignInDto } from './dto/signin.dto.js';
import { createHash, randomBytes, randomInt } from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Otp } from './entities/otp.entity.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { MailService } from '../mail/mail.service.js';
import { ConfigService } from '@nestjs/config';
import { SessionService } from '../session/session.service.js';
import { AuthenticatedUser } from '../common/strategies/jwt.strategy.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(PasswordReset) private readonly resetRepo: Repository<PasswordReset>,
    @InjectRepository(Otp) private readonly otpRepo: Repository<Otp>,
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

    await this.otpRepo.upsert(
      {
        email: email,
        passwordHash: await argon2.hash(password),
        codeHash: await argon2.hash(code),
        expiresAt: new Date(Date.now() + Number(this.config.getOrThrow('OTP_TTL_MINUTES')) * 60 * 1000),
        attempts: 0,
      },
      ['email'],
    );

    this.config.getOrThrow('NODE_ENV') === 'development'
      ? console.log(`${code} | ${email}`)
      : await this.mailService.sendOtp(email, code);

    return { message: 'verification code sent' };
  }

  async verifyEmail({ email, code }: VerifyEmailDto) {
    const otp = await this.otpRepo.findOneBy({ email });

    if (!otp || otp.expiresAt < new Date() || otp.attempts >= Number(this.config.getOrThrow('OTP_MAX_ATTEMPTS'))) {
      throw new BadRequestException('invalid or expired code');
    }

    if (!(await argon2.verify(otp.codeHash, code))) {
      await this.otpRepo.increment({ email }, 'attempts', 1);

      throw new BadRequestException('invalid or expired code');
    }

    const user = await this.usersService.createVerified(email, otp.passwordHash);
    await this.otpRepo.delete({ email });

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

    const revoked = await this.sessionService.revokeSessionById(session.id);
    if (revoked.affected !== 1) throw new UnauthorizedException('invalid refresh token');

    return {
      accessToken: this.getJwtToken(user),
      refreshToken: await this.sessionService.createToken(user.id, session.familyId),
    };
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

    await this.resetRepo.upsert(
      {
        email,
        tokenHash: this.hashToken(resetToken),
        expiresAt: new Date(Date.now() + Number(this.config.getOrThrow('PASSWORD_RESET_TTL_MINUTES')) * 60 * 1000),
      },
      ['email'],
    );

    const link = `${this.config.getOrThrow('FRONTEND_URL')}${this.config.getOrThrow('PASSWORD_RESET_PATH')}?token=${resetToken}`;

    this.config.getOrThrow('NODE_ENV') === 'development'
      ? console.log(`Password reset link: ${link}`)
      : await this.mailService.sendPasswordReset(email, link);

    return message;
  }

  async resetPassword(resetToken: string, newPassword: string) {
    const passwordReset = await this.resetRepo.findOneBy({ tokenHash: this.hashToken(resetToken) });

    if (!passwordReset || passwordReset.expiresAt < new Date()) {
      throw new BadRequestException('invalid or expired link');
    }

    const user = await this.usersService.findByEmail(passwordReset.email);

    if (!user) {
      throw new BadRequestException('invalid or expired link');
    }

    await this.usersService.updateUserHashedPassword(user.id, await argon2.hash(newPassword));

    await this.sessionService.revokeAllSessionsByUserId(user.id);

    await this.resetRepo.delete({ id: passwordReset.id });

    return { message: 'password updated' };
  }
}
