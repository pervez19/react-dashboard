import { useCallback, useState } from 'react';
import { Link as RouterLink, generatePath, useNavigate, useParams } from 'react-router-dom';
import { Alert, Paper, Stack, Typography } from '@mui/material';
import { PencilSimple as EditIcon, Trash as DeleteIcon } from '@phosphor-icons/react';
import { Button } from '../../../shared/components/Button/Button';
import { ContentSkeleton } from '../../../core/components/Skeleton/Skeleton';
import { PageHeader } from '../../../shared/components/PageHeader/PageHeader';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog/ConfirmDialog';
import { useApi } from '../../../shared/hooks/useApi';
import { useAuth } from '../../../shared/hooks/useAuth';
import { notificationService } from '../../../core/services/notificationService';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { FULL_BLEED, ROUTES } from '../../../core/constants/appConstants';
import { roleService } from '../services/roleService';
import { isBuiltInRole } from '../utils/accountRoleUtils';
import { RolePermissions } from './RolePermissions';

export default function RoleDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const fetchRole = useCallback((signal: AbortSignal) => roleService.get(id, signal), [id]);
  const { data: role, isLoading, error } = useApi(fetchRole);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (isLoading) return <ContentSkeleton />;
  if (error || !role) return <Alert severity="error">{error?.message ?? 'Role not found.'}</Alert>;

  const builtIn = isBuiltInRole(role);

  const deleteRole = async () => {
    setDeleting(true);
    try {
      await roleService.remove(role.id);
      notificationService.success(`Role "${role.name}" deleted.`);
      navigate(ROUTES.ROLES);
    } catch {
      setDeleting(false); // the error interceptor has shown the message
      setConfirmDelete(false);
    }
  };

  return (
    <Stack spacing={2} useFlexGap>
      <PageHeader
        title={role.name}
        subtitle={role.description || undefined}
        backTo={ROUTES.ROLES}
        backLabel="All roles"
        actions={
          !builtIn && (
            <>
              {hasPermission(PERMISSIONS.UPDATE_ROLE) && (
                <Button kind={ButtonType.SECONDARY} startIcon={<EditIcon />} component={RouterLink}
                  to={generatePath(ROUTES.ROLE_EDIT, { id: String(role.id) })}>
                  Edit
                </Button>
              )}
              {hasPermission(PERMISSIONS.DELETE_ROLE) && (
                <Button kind={ButtonType.DANGER} startIcon={<DeleteIcon />} onClick={() => setConfirmDelete(true)}>
                  Delete
                </Button>
              )}
            </>
          )
        }
      />

      {builtIn && <Alert severity="info">This role came with your account. It can be viewed here, but not changed.</Alert>}

      <Paper variant="outlined" component="section" aria-labelledby="role-permissions-title" sx={{ ...FULL_BLEED, py: 1.5 }}>
        <Typography id="role-permissions-title" variant="h6" component="h2" fontWeight={600} sx={{ fontSize: 15, mb: 1 }}>
          Permissions of this role
        </Typography>
        <RolePermissions role={role} />
      </Paper>

      <ConfirmDialog
        open={confirmDelete}
        message={`Delete the role "${role.name}"? This cannot be undone. A role that is assigned to users cannot be deleted.`}
        confirmLabel="Delete"
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void deleteRole()}
      />
    </Stack>
  );
}
