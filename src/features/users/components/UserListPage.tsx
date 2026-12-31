import { useState } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import { Avatar, Stack, Typography } from '@mui/material';
import { Eye as ViewIcon, PencilSimple as EditIcon, Trash as DeleteIcon } from '@phosphor-icons/react';
import AddIcon from '@mui/icons-material/Add';
import RoleIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import { Report, dayRangeToEpoch, type ReportConfig, type ReportFilter } from '../../../shared/components/Report';
import { useAuth } from '../../../shared/hooks/useAuth';
import { notificationService } from '../../../core/services/notificationService';
import { getInitials } from '../../../core/utils/commonUtils';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { ROUTES } from '../../../core/constants/appConstants';
import { useRoles } from '../../roles/hooks/useRoles';
import { userService } from '../services/userService';
import { canManageUser, isSelf, rolesOf } from '../utils/userUtils';
import type { ManagedUser } from '../types/userTypes';
import { RoleBadges } from '../../roles/components/RoleBadges';
import { UserStatusSwitch } from './UserStatusSwitch';

export default function UserListPage() {
  const navigate = useNavigate();
  const { user: me, isSuperAdmin } = useAuth();
  const { roles, canReadRoles } = useRoles();
  const [reloadKey, setReloadKey] = useState(0);

  const deleteUser = async (user: ManagedUser) => {
    await userService.remove(user.id);
    notificationService.success(`User "${user.name}" deleted.`);
  };

  const createdFilter: ReportFilter = { key: 'createdAt', label: 'Created', type: 'dateRange' };
  const statusFilter: ReportFilter = {
    key: 'enabled',
    label: 'Status',
    type: 'select',
    options: [{ label: 'Active', value: 'true' }, { label: 'Inactive', value: 'false' }],
  };
  const roleFilter: ReportFilter = {
    key: 'roleId',
    label: 'Role',
    type: 'select',
    icon: <RoleIcon />,
    options: roles.map((role) => ({ label: role.name, value: String(role.id) })),
  };

  const config: ReportConfig<ManagedUser> = {
    title: 'Users',
    description: 'People who can sign in to your account, and their roles.',
    fullPage: true,
    reloadKey,
    emptyMessage: 'No users match this search.',
    fetch: (params, signal) => userService.list(dayRangeToEpoch(params, 'createdAt'), signal),
    search: { placeholder: 'Search name or email...' },
    defaultSort: { sortBy: 'createdAt', sortDirection: 'DESC' },
    exportFileName: 'users',
    exportPermission: PERMISSIONS.EXPORT_USERS,
    filters: canReadRoles ? [createdFilter, statusFilter, roleFilter] : [createdFilter, statusFilter],
    columns: [
      {
        key: 'name',
        title: 'Name',
        sortable: true,
        render: (user) => (
          <Stack direction="row" spacing={1} alignItems="center">
            <Avatar aria-hidden sx={{ width: 26, height: 26, fontSize: 11, fontWeight: 600, color: 'primary.main', bgcolor: 'rgba(var(--mui-palette-primary-mainChannel) / 0.12)' }}>{getInitials(user.name)}</Avatar>
            <Typography variant="body2" fontWeight={500}>{user.name}{isSelf(user, me?.email) && ' (you)'}</Typography>
          </Stack>
        ),
      },
      { key: 'email', title: 'Email', sortable: true },
      { key: 'roles', title: 'Roles', render: (user) => <RoleBadges roles={rolesOf(user, roles)} /> },
      { key: 'enabled', title: 'Status', render: (user) => <UserStatusSwitch user={user} onChanged={() => setReloadKey((key) => key + 1)} /> },
      { key: 'createdAt', title: 'Created', type: 'date', sortable: true },
    ],
    headerActions: [
      {
        key: 'create',
        label: 'Create user',
        icon: <AddIcon />,
        permission: PERMISSIONS.CREATE_USER,
        onClick: () => navigate(ROUTES.USER_NEW),
      },
    ],
    rowActions: [
      {
        key: 'view',
        label: 'View',
        icon: <ViewIcon />,
        permission: PERMISSIONS.READ_USER,
        onClick: (user) => navigate(generatePath(ROUTES.USER_DETAILS, { id: String(user.id) })),
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: <EditIcon />,
        permission: PERMISSIONS.UPDATE_USER,
        hidden: (user) => !canManageUser(user, isSuperAdmin),
        // After saving or going back, the form returns here instead of to the details page.
        onClick: (user) => navigate(generatePath(ROUTES.USER_EDIT, { id: String(user.id) }), { state: { from: ROUTES.USERS } }),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: <DeleteIcon />,
        color: 'error',
        permission: PERMISSIONS.DELETE_USER,
        hidden: (user) => !canManageUser(user, isSuperAdmin) || isSelf(user, me?.email),
        confirm: 'Delete this user? They are signed out and can no longer sign in. This cannot be undone.',
        onClick: deleteUser,
      },
    ],
  };

  return <Report config={config} />;
}
