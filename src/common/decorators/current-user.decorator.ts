import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { type AuthenticatedUser } from '../strategies/jwt.strategy.js';

export const CurrentUser = createParamDecorator(
  //
  function (data: keyof AuthenticatedUser | undefined, context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();

    return data ? req.user[data] : req.user;
  },
);

