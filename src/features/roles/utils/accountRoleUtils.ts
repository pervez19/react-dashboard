import type { AccountRole, RoleCode } from '../types/roleTypes';

export const SUPER_ADMIN_CODE: RoleCode = 'ROLE_SUPER_ADMIN';

/** The backend requires a type; this one grants nothing by itself, so a new role can do only what its permissions allow. */
export const CUSTOM_ROLE_CODE: RoleCode = 'ROLE_MODERATOR';

/** The roles that came with the account. They are shown, but never changed from this app. */
export const isBuiltInRole = (role: AccountRole): boolean => role.isDefault || role.code === SUPER_ADMIN_CODE;

/** "Add: A, B" and "Remove: C" on their own lines, for a confirmation; empty when nothing changed. */
export function describeChanges(items: readonly { id: number; name: string }[], before: readonly number[], after: readonly number[]): string {
  const names = (ids: readonly number[]) => ids.map((id) => items.find((item) => item.id === id)?.name ?? `#${id}`).join(', ');
  const added = after.filter((id) => !before.includes(id));
  const removed = before.filter((id) => !after.includes(id));
  return [added.length > 0 && `Add: ${names(added)}`, removed.length > 0 && `Remove: ${names(removed)}`].filter(Boolean).join('\n');
}
