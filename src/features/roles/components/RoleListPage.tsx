import { generatePath, useNavigate } from 'react-router-dom';
import { Eye as ViewIcon, PencilSimple as EditIcon, Trash as DeleteIcon } from '@phosphor-icons/react';
import AddIcon from '@mui/icons-material/Add';
import { Report, dayRangeToEpoch, type ReportConfig } from '../../../shared/components/Report';
import { StatusBadge } from '../../../shared/components/StatusBadge/StatusBadge';
import { notificationService } from '../../../core/services/notificationService';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { ROUTES } from '../../../core/constants/appConstants';
import { roleService } from '../services/roleService';
import { isBuiltInRole } from '../utils/accountRoleUtils';
import type { AccountRole } from '../types/roleTypes';

export default function RoleListPage() {
  const navigate = useNavigate();

  const deleteRole = async (role: AccountRole) => {
    await roleService.remove(role.id);
    notificationService.success(`Role "${role.name}" deleted.`);
  };

  const config: ReportConfig<AccountRole> = {
    title: 'Roles',
    description: 'A role is a set of permissions you give to users.',
    fullPage: true,
    emptyMessage: 'No roles match this search.',
    fetch: (params, signal) => roleService.list(dayRangeToEpoch(params, 'createdAt'), signal),
    search: { placeholder: 'Search name or description...' },
    defaultSort: { sortBy: 'name', sortDirection: 'ASC' },
    exportFileName: 'roles',
    exportPermission: PERMISSIONS.EXPORT_ROLES,
    filters: [
      { key: 'createdAt', label: 'Created', type: 'dateRange' },
      {
        key: 'isDefault',
        label: 'Kind',
        type: 'select',
        options: [{ label: 'Built-in', value: 'true' }, { label: 'Custom', value: 'false' }],
      },
    ],
    columns: [
      { key: 'name', title: 'Role', sortable: true },
      { key: 'description', title: 'Description' },
      {
        key: 'isDefault',
        title: 'Kind',
        render: (role) => (isBuiltInRole(role) ? <StatusBadge label="Built-in" /> : <StatusBadge label="Custom" color="primary" />),
      },
      { key: 'createdAt', title: 'Created', type: 'date', sortable: true },
    ],
    headerActions: [
      {
        key: 'create',
        label: 'Create role',
        icon: <AddIcon />,
        permission: PERMISSIONS.CREATE_ROLE,
        onClick: () => navigate(ROUTES.ROLE_NEW),
      },
    ],
    rowActions: [
      {
        key: 'view',
        label: 'View',
        icon: <ViewIcon />,
        permission: PERMISSIONS.READ_ROLES,
        onClick: (role) => navigate(generatePath(ROUTES.ROLE_DETAILS, { id: String(role.id) })),
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: <EditIcon />,
        permission: PERMISSIONS.UPDATE_ROLE,
        hidden: isBuiltInRole,
        // After saving or going back, the form returns here instead of to the details page.
        onClick: (role) => navigate(generatePath(ROUTES.ROLE_EDIT, { id: String(role.id) }), { state: { from: ROUTES.ROLES } }),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: <DeleteIcon />,
        color: 'error',
        permission: PERMISSIONS.DELETE_ROLE,
        hidden: isBuiltInRole,
        confirm: 'Delete this role? This cannot be undone. A role that is assigned to users cannot be deleted.',
        onClick: deleteRole,
      },
    ],
  };

  return <Report config={config} />;
}
