import { Report, type ReportConfig } from '../../../shared/components/Report';
import { permissionService } from '../services/permissionService';
import type { Permission } from '../types/roleTypes';

const config: ReportConfig<Permission> = {
  title: 'Permissions',
  description: 'Everything a role can allow. Open a role to give it permissions.',
  fullPage: true,
  emptyMessage: 'No permissions match this search.',
  fetch: (params, signal) => permissionService.list(params, signal),
  search: { placeholder: 'Search name, key or description...' },
  defaultSort: { sortBy: 'name', sortDirection: 'ASC' },
  exportFileName: 'permissions',
  columns: [
    { key: 'name', title: 'Permission', sortable: true },
    { key: 'value', title: 'Key', sortable: true },
    { key: 'description', title: 'Description' },
  ],
};

export default function PermissionListPage() {
  return <Report config={config} />;
}
