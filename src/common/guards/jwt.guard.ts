import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtGuard extends AuthGuard('jwt') {
  handleRequest<TUser = unknown>(err: unknown, user: false | TUser | undefined): TUser {
    if (err || !user) {
      throw new UnauthorizedException('invalid or expired access token');
    }

    return user;
  }
}
