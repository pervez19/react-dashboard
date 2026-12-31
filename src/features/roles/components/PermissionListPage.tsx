import { Report, type ReportConfig } from '../../../shared/components/Report';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { permissionService } from '../services/permissionService';
import type { Permission } from '../types/roleTypes';
import { groupName } from '../utils/permissionGroups';

const config: ReportConfig<Permission & { group: string }> = {
  title: 'Permissions',
  description: 'Everything a role can allow. Open a role to give it permissions.',
  fullPage: true,
  emptyMessage: 'No permissions match this search.',
  fetch: async (params, signal) => {
    const page = await permissionService.list(params, signal);
    return { ...page, content: page.content.map((permission) => ({ ...permission, group: groupName(permission.value) })) };
  },
  search: { placeholder: 'Search name, key or description...' },
  defaultSort: { sortBy: 'name', sortDirection: 'ASC' },
  exportFileName: 'permissions',
  exportPermission: PERMISSIONS.EXPORT_PERMISSIONS,
  columns: [
    { key: 'group', title: 'Group' },
    { key: 'name', title: 'Permission', sortable: true },
    { key: 'value', title: 'Key', sortable: true },
    { key: 'description', title: 'Description' },
  ],
};

export default function PermissionListPage() {
  return <Report config={config} />;
}
