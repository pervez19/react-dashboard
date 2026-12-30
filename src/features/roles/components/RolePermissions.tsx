import { useCallback, useState } from 'react';
import { Alert, Stack, Typography } from '@mui/material';
import { Button } from '../../../shared/components/Button/Button';
import { CheckboxList } from '../../../shared/components/CheckboxList/CheckboxList';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '../../../shared/components/EmptyState/EmptyState';
import { LinesSkeleton } from '../../../core/components/Skeleton/Skeleton';
import { useApi } from '../../../shared/hooks/useApi';
import { useAuth } from '../../../shared/hooks/useAuth';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { SOFT_BUTTON_TYPE } from '../../../core/constants/themeConstants';
import { notificationService } from '../../../core/services/notificationService';
import { permissionService } from '../services/permissionService';
import { roleService } from '../services/roleService';
import { describeChanges, isBuiltInRole } from '../utils/accountRoleUtils';
import type { AccountRole, Permission } from '../types/roleTypes';
import { PermissionGrid } from './PermissionGrid';

/** The permissions of a role: editable for custom roles, for users who may assign permissions. */
export function RolePermissions({ role }: { role: AccountRole }) {
  const { hasPermission } = useAuth();
  const canEdit =
    !isBuiltInRole(role) && hasPermission(PERMISSIONS.ASSIGN_ROLE_PERMISSIONS) && hasPermission(PERMISSIONS.READ_PERMISSIONS);
  const fetchPermissions = useCallback(
    (signal: AbortSignal) =>
      Promise.all([roleService.getPermissions(role.id, signal), canEdit ? permissionService.listAll(signal) : Promise.resolve([])]),
    [role.id, canEdit],
  );
  const { data, isLoading, error, reload } = useApi(fetchPermissions);
  /** The edited selection; null = nothing changed yet. */
  const [draftIds, setDraftIds] = useState<number[] | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  if (isLoading) return <LinesSkeleton lines={6} />;
  if (error || !data) return <Alert severity="error">{error?.message ?? 'Permissions could not be loaded.'}</Alert>;

  const [assigned, permissions] = data;
  if (!canEdit) {
    return assigned.length > 0
      ? <PermissionGrid permissions={assigned} />
      : <EmptyState title="No permissions" description="This role has no permissions yet." />;
  }

  const assignedIds = assigned.map((permission) => permission.id);
  const selectedIds = draftIds ?? assignedIds;
  const isAssigned = (permission: Permission) => assignedIds.includes(permission.id);
  // What the role already has comes first, so it is visible without scrolling.
  const ordered = [...permissions.filter(isAssigned), ...permissions.filter((permission) => !isAssigned(permission))];
  const changes = describeChanges(permissions, assignedIds, selectedIds);

  const toItem = (permission: Permission) => {
    // Nobody can hand out more than they have themselves (the backend checks this too).
    const locked = !isAssigned(permission) && !hasPermission(permission.value);
    const description = locked ? 'You can only give permissions that you have yourself.' : permission.description || permission.value;
    return { id: permission.id, label: permission.name, description, disabled: locked };
  };

  const save = async () => {
    setSaving(true);
    try {
      await roleService.setPermissions(role.id, selectedIds);
      notificationService.success(`Permissions of "${role.name}" saved.`);
      setDraftIds(null);
      reload();
    } catch {
      // the error interceptor has shown the message
    } finally {
      setSaving(false);
      setConfirming(false);
    }
  };

  return (
    <Stack spacing={1.5}>
      <Typography variant="body2" color="text.secondary">
        {selectedIds.length} of {permissions.length} selected. Changes apply to everyone with this role.
      </Typography>
      <CheckboxList label="Permissions" items={ordered.map(toItem)} selected={selectedIds} onChange={setDraftIds} />
      <Stack direction="row" spacing={1} justifyContent="flex-end">
        <Button kind={SOFT_BUTTON_TYPE} onClick={() => setDraftIds(null)} disabled={!changes}>Discard changes</Button>
        <Button onClick={() => setConfirming(true)} disabled={!changes}>Save permissions</Button>
      </Stack>

      <ConfirmDialog
        open={confirming}
        title={`Change permissions of ${role.name}`}
        message={`${changes}\n\nThis applies to everyone with this role. People who are signed in get the change when their session refreshes.`}
        confirmLabel="Save permissions"
        loading={saving}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void save()}
      />
    </Stack>
  );
}
