import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import { passwordResetTemplate } from './templates/password-reset.template.js';
import { otpTemplate } from './templates/otp.template.js';

@Injectable()
export class MailService {
  constructor(
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
  ) {}

  async sendOtp(to: string, code: string): Promise<void> {
    const expiresInMinutes = Number(this.config.getOrThrow('OTP_TTL_MINUTES'));

    await this.mailer.sendMail({
      to: to,
      subject: 'Your verification code',
      text: `Your verification code is ${code}. It expires in ${expiresInMinutes} minutes.`,
      html: otpTemplate(code, expiresInMinutes),
    });
  }

  async sendPasswordReset(to: string, link: string): Promise<void> {
    const expiresInMinutes = Number(this.config.getOrThrow('PASSWORD_RESET_TTL_MINUTES'));

    await this.mailer.sendMail({
      to: to,
      subject: 'Reset your password',
      text: `Click the link to reset your password: ${link}\nThis link expires in ${expiresInMinutes} minutes.`,
      html: passwordResetTemplate(link, expiresInMinutes),
    });
  }
}
