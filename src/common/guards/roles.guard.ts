import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride(ROLES_KEY, [context.getHandler(), context.getClass()]);

    if (!roles || roles.length === 0) return true;

    const { user } = context.switchToHttp().getRequest();

    if (!user) throw new UnauthorizedException();

    if (!roles.includes(user.role)) {
      throw new ForbiddenException('insufficient role');
    }

    return true;
  }
}
