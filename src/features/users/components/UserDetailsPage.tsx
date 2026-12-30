import { useCallback, useMemo, useState } from 'react';
import { Link as RouterLink, generatePath, useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Divider, Link, Paper, Stack, Typography } from '@mui/material';
import { CalendarBlank, Envelope, PencilSimple as EditIcon, Pulse, Trash as DeleteIcon, User } from '@phosphor-icons/react';
import { Button } from '../../../shared/components/Button/Button';
import { ContentSkeleton } from '../../../core/components/Skeleton/Skeleton';
import { PageHeader } from '../../../shared/components/PageHeader/PageHeader';
import { DetailList } from '../../../shared/components/DetailList/DetailList';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '../../../shared/components/EmptyState/EmptyState';
import { useApi } from '../../../shared/hooks/useApi';
import { useAuth } from '../../../shared/hooks/useAuth';
import { notificationService } from '../../../core/services/notificationService';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { FULL_BLEED, ROUTES } from '../../../core/constants/appConstants';
import { useRoles } from '../../roles/hooks/useRoles';
import { userService } from '../services/userService';
import { canManageUser, isSelf, rolesOf } from '../utils/userUtils';
import { EffectivePermissions } from './EffectivePermissions';
import { UserStatusSwitch } from './UserStatusSwitch';

export default function UserDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user: me, hasPermission, isSuperAdmin } = useAuth();
  const fetchUser = useCallback((signal: AbortSignal) => userService.get(id, signal), [id]);
  const { data: user, isLoading, error, reload } = useApi(fetchUser);
  const { roles, canReadRoles, isLoading: rolesLoading } = useRoles();
  const userRoles = useMemo(() => (user ? rolesOf(user, roles) : []), [user, roles]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Only for the first load: loading again after a status change keeps the page, so the switch can slide.
  const firstLoad = isLoading && String(user?.id) !== id;
  if (firstLoad || rolesLoading) return <ContentSkeleton />;
  if (error || !user) return <Alert severity="error">{error?.message ?? 'User not found.'}</Alert>;

  const canManage = canManageUser(user, isSuperAdmin);
  const canEdit = canManage && hasPermission(PERMISSIONS.UPDATE_USER);
  const canDelete = canManage && hasPermission(PERMISSIONS.DELETE_USER) && !isSelf(user, me?.email);

  const deleteUser = async () => {
    setDeleting(true);
    try {
      await userService.remove(user.id);
      notificationService.success(`User "${user.name}" deleted.`);
      navigate(ROUTES.USERS);
    } catch {
      setDeleting(false); // the error interceptor has shown the message
      setConfirmDelete(false);
    }
  };

  return (
    <Stack spacing={2} useFlexGap>
      <PageHeader
        title={user.name}
        backTo={ROUTES.USERS}
        backLabel="All users"
        actions={
          <>
            {canEdit && (
              <Button kind={ButtonType.SECONDARY} startIcon={<EditIcon />} component={RouterLink}
                to={generatePath(ROUTES.USER_EDIT, { id: String(user.id) })}>
                Edit
              </Button>
            )}
            {canDelete && (
              <Button kind={ButtonType.DANGER} startIcon={<DeleteIcon />} onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            )}
          </>
        }
      />

      <Paper variant="outlined" sx={{ ...FULL_BLEED, py: 1.25 }}>
        <DetailList
          items={[
            { label: 'Full name', icon: <User />, value: user.name },
            { label: 'Email', icon: <Envelope />, value: <Link href={`mailto:${user.email}`}>{user.email}</Link> },
            { label: 'Status', icon: <Pulse />, value: <UserStatusSwitch user={user} onChanged={reload} /> },
            { label: 'Created', icon: <CalendarBlank />, value: new Date(user.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) },
          ]}
        />
      </Paper>

      <Paper variant="outlined" component="section" aria-labelledby="user-roles-title" sx={{ ...FULL_BLEED, py: 1.5 }}>
        <Typography id="user-roles-title" variant="h6" component="h2" fontWeight={600} sx={{ fontSize: 15 }}>
          Roles
        </Typography>

        {userRoles.length === 0 ? (
          <EmptyState title="No roles yet" description="This user has no permissions. Edit the user to assign a role." />
        ) : (
          <Stack divider={<Divider />}>
            {userRoles.map((role) => (
              <Stack key={role.id} direction="row" spacing={2} justifyContent="space-between" alignItems="center" sx={{ py: 1 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={600}>{role.name}</Typography>
                  <Typography variant="caption" color="text.secondary" component="p">
                    {role.description || 'No description'}
                  </Typography>
                </Box>
                {canReadRoles && (
                  <Button kind={ButtonType.SECONDARY} component={RouterLink} to={generatePath(ROUTES.ROLE_DETAILS, { id: String(role.id) })}
                    aria-label={`View role ${role.name}`} sx={{ flexShrink: 0 }}>
                    View role
                  </Button>
                )}
              </Stack>
            ))}
          </Stack>
        )}
      </Paper>

      {userRoles.length > 0 && (
        <Paper variant="outlined" component="section" aria-labelledby="user-permissions-title" sx={{ ...FULL_BLEED, py: 1.5 }}>
          <Typography id="user-permissions-title" variant="h6" component="h2" fontWeight={600} sx={{ fontSize: 15 }}>
            Effective permissions
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Everything this user can do. Permissions always come from a role, never from the user directly.
          </Typography>
          {canReadRoles
            ? <EffectivePermissions roles={userRoles} />
            : <Alert severity="info">You need permission to view roles to see this.</Alert>}
        </Paper>
      )}

      <ConfirmDialog
        open={confirmDelete}
        message={`Delete ${user.name}? They are signed out and can no longer sign in. This cannot be undone.`}
        confirmLabel="Delete"
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void deleteUser()}
      />
    </Stack>
  );
}
