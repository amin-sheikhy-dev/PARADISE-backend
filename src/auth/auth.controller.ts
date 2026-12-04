import { Controller, Post, Body, Res, HttpCode } from '@nestjs/common';
import { Cookies, UnauthorizedException, CookieSerializeOptions } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { SignUpDto } from './dto/signup.dto.js';
import { SignInDto } from './dto/signin.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { Throttle } from '@nestjs/throttler';
import { ApiTags } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { HttpAdapterHost } from '@nestjs/core';

const REFRESH_COOKIE = 'refresh_token';
const ACCESS_COOKIE = 'access_token';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly adapterHost: HttpAdapterHost,
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  private get refreshCookieOptions(): CookieSerializeOptions {
    return {
      httpOnly: true,
      secure: this.config.get('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: '/auth',
      maxAge: Number(this.config.getOrThrow('REFRESH_TOKEN_TTL_DAYS')) * 24 * 60 * 60, // second
    };
  }

  private get accessCookieOptions(): CookieSerializeOptions {
    return {
      httpOnly: true,
      secure: this.config.get('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: Number(this.config.getOrThrow('JWT_ACCESS_TTL_MINUTES')) * 60, // second
    };
  }

  @Post('signup')
  @Throttle({ default: { ttl: 60_000, limit: 3 } })
  signup(@Body() userData: SignUpDto) {
    return this.authService.signup(userData);
  }

  @Post('verify-email')
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @HttpCode(200)
  async verifyEmail(@Body() data: VerifyEmailDto, @Res({ passthrough: true }) res: unknown) {
    const { accessToken, refreshToken } = await this.authService.verifyEmail(data);

    this.adapterHost.httpAdapter.setCookie(res, REFRESH_COOKIE, refreshToken, this.refreshCookieOptions);
    this.adapterHost.httpAdapter.setCookie(res, ACCESS_COOKIE, accessToken, this.accessCookieOptions);

    return { message: 'email verified' };
  }

  @Post('signin')
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @HttpCode(200)
  async signin(@Body() userData: SignInDto, @Res({ passthrough: true }) res: unknown) {
    const { accessToken, refreshToken } = await this.authService.signin(userData);

    this.adapterHost.httpAdapter.setCookie(res, REFRESH_COOKIE, refreshToken, this.refreshCookieOptions);
    this.adapterHost.httpAdapter.setCookie(res, ACCESS_COOKIE, accessToken, this.accessCookieOptions);

    return { message: 'signed in' };
  }

  @Post('refresh')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @HttpCode(200)
  async refresh(@Cookies(REFRESH_COOKIE) token: string | undefined, @Res({ passthrough: true }) res: unknown) {
    if (!token) throw new UnauthorizedException('missing refresh token');

    const { accessToken, refreshToken } = await this.authService.refresh(token);

    this.adapterHost.httpAdapter.setCookie(res, REFRESH_COOKIE, refreshToken, this.refreshCookieOptions);
    this.adapterHost.httpAdapter.setCookie(res, ACCESS_COOKIE, accessToken, this.accessCookieOptions);

    return { message: 'token refreshed' };
  }

  @Post('signout')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @HttpCode(200)
  async signout(@Cookies(REFRESH_COOKIE) token: string | undefined, @Res({ passthrough: true }) res: unknown) {
    if (token) await this.authService.signout(token);

    this.adapterHost.httpAdapter.clearCookie(res, REFRESH_COOKIE, { path: '/auth' });
    this.adapterHost.httpAdapter.clearCookie(res, ACCESS_COOKIE, { path: '/' });

    return { message: 'logged out' };
  }

  @Post('forgot-password')
  @Throttle({ default: { ttl: 60_000, limit: 3 } })
  forgotPassword(@Body() forgotPasswordData: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordData.email);
  }

  @Post('reset-password')
  @Throttle({ default: { ttl: 60_000, limit: 3 } })
  resetPassword(@Body() resetPasswordData: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordData.token, resetPasswordData.password);
  }
}
