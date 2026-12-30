import type { AccountRole, Permission } from '../../roles/types/roleTypes';

export interface EffectivePermission extends Permission {
  /** Names of the roles that give this permission. */
  roleNames: string[];
}

/** All permissions of the given roles, each listed once, sorted by name. */
export function mergePermissions(sources: { role: AccountRole; permissions: Permission[] }[]): EffectivePermission[] {
  const byId = new Map<number, EffectivePermission>();
  for (const { role, permissions } of sources) {
    for (const permission of permissions) {
      const known = byId.get(permission.id);
      if (known) known.roleNames.push(role.name);
      else byId.set(permission.id, { ...permission, roleNames: [role.name] });
    }
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}
