import { Role, Permission } from '../types';

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  USER: [
    'project:create',
    'project:read',
    'project:update',
    'project:delete',
    'target:create',
    'target:read',
    'target:update',
    'target:delete',
    'security_test:run',
    'finding:create',
    'finding:read',
    'finding:update',
    'finding:delete',
    'report:create',
    'report:read',
  ],
  RESEARCHER: [
    'project:create',
    'project:read',
    'project:update',
    'project:delete',
    'target:create',
    'target:read',
    'target:update',
    'target:delete',
    'security_test:run',
    'finding:create',
    'finding:read',
    'finding:update',
    'finding:delete',
    'report:create',
    'report:read',
    'audit:read',
  ],
  ADMIN: [
    'project:create',
    'project:read',
    'project:update',
    'project:delete',
    'target:create',
    'target:read',
    'target:update',
    'target:delete',
    'security_test:run',
    'finding:create',
    'finding:read',
    'finding:update',
    'finding:delete',
    'report:create',
    'report:read',
    'audit:read',
    'admin:manage',
  ],
};

export function getPermissionsForRole(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] || [];
}

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return getPermissionsForRole(role).includes(permission);
}
