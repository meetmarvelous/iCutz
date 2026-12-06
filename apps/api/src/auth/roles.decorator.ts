import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@icutz/shared';

export const ROLES_KEY = 'icutz_roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: UserRole;
  tokenVersion: number;
}
