import type { Permission } from '../types/roleTypes';

/** Menu name of what a permission is about, by the end of its value ("create-partner", "read-partners" -> "partner"). */
const GROUP_NAMES: Record<string, string> = {
  'partner-dashboard': 'Dashboard',
  partner: 'Partners',
  project: 'Projects',
  'partner-project': 'Assignments',
  'audit-log': 'Audit Logs',
  user: 'Users',
  role: 'Roles',
  'role-permission': 'Roles', // assign-role-permissions
  permission: 'Permissions',
  account: 'Account',
};
const OTHER = 'Other';
const GROUP_ORDER = [...new Set(Object.values(GROUP_NAMES)), OTHER];
const ACTION_ORDER = ['read', 'create', 'update', 'delete', 'assign', 'remove', 'export'];

const actionOf = (value: string) => value.split('-')[0];

/** "read-partners" -> "Partners". A permission this app does not know yet goes to "Other". */
export function groupName(value: string): string {
  const resource = value.slice(actionOf(value).length + 1).replace(/s$/, '');
  return GROUP_NAMES[resource] ?? OTHER;
}

/** Groups in menu order, without empty ones; inside a group: read, create, update, delete, ... */
export function groupPermissions<T extends Permission>(permissions: readonly T[]): { name: string; permissions: T[] }[] {
  const actionIndex = (permission: T) => ACTION_ORDER.indexOf(actionOf(permission.value));
  return GROUP_ORDER.map((name) => ({
    name,
    permissions: permissions
      .filter((permission) => groupName(permission.value) === name)
      .sort((a, b) => actionIndex(a) - actionIndex(b)),
  })).filter((group) => group.permissions.length > 0);
}
