import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

export enum Role {
  User = 'user',
  Admin = 'admin',
  Owner = 'owner',
}

export function Roles(...roles: Role[]) {
  return SetMetadata(ROLES_KEY, roles);
}
