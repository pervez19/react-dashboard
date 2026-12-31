import { groupName, groupPermissions } from '../../features/roles/utils/permissionGroups';
import { PERMISSIONS } from '../../core/constants/permissions';

describe('permissionGroups', () => {
  it('puts every permission the app checks in a named group', () => {
    expect(Object.values(PERMISSIONS).filter((value) => groupName(value) === 'Other')).toEqual([]);
    expect(groupName('export-partner-projects')).toBe('Assignments');
    expect(groupName('assign-role-permissions')).toBe('Roles');
  });

  it('orders groups and actions, and keeps unknown permissions under Other', () => {
    const values = ['print-badges', 'export-users', 'create-user', 'delete-partner', 'read-users'];
    const groups = groupPermissions(values.map((value, id) => ({ id, name: value, value, description: null })));
    expect(groups.map((group) => [group.name, group.permissions.map((p) => p.value)])).toEqual([
      ['Partners', ['delete-partner']],
      ['Users', ['read-users', 'create-user', 'export-users']],
      ['Other', ['print-badges']],
    ]);
  });
});
