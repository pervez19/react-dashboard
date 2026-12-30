import type { AccountRole, RoleCode } from '../../roles/types/roleTypes';
import { SUPER_ADMIN_CODE } from '../../roles/utils/accountRoleUtils';
import type { ManagedUser } from '../types/userTypes';

const ROLE_TYPE_LABELS: Record<RoleCode, string> = {
  ROLE_SUPER_ADMIN: 'Super Admin',
  ROLE_ADMIN: 'Admin',
  ROLE_MODERATOR: 'Moderator',
};

/** The user's roles with their names; a role missing from `roles` (not loaded or not readable) is named by its type. */
export function rolesOf(user: ManagedUser, roles: readonly AccountRole[]): AccountRole[] {
  return user.roleIds.map((id, index) => {
    const code = user.roles[index]!;
    return roles.find((role) => role.id === id) ?? { id, code, name: ROLE_TYPE_LABELS[code] ?? code, description: null, isDefault: false };
  });
}

/** Same rule as the backend: only a Super Admin can change or delete a Super Admin. */
export const canManageUser = (user: ManagedUser, actorIsSuperAdmin: boolean): boolean =>
  actorIsSuperAdmin || !user.roles.includes(SUPER_ADMIN_CODE);

/** Emails are unique across all accounts and compared case-insensitively by the backend. */
export const isSelf = (user: ManagedUser, ownEmail: string | undefined): boolean =>
  user.email.toLowerCase() === ownEmail?.toLowerCase();
