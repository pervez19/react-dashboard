import { useCallback } from 'react';
import { Alert } from '@mui/material';
import { EmptyState } from '../../../shared/components/EmptyState/EmptyState';
import { LinesSkeleton } from '../../../core/components/Skeleton/Skeleton';
import { useApi } from '../../../shared/hooks/useApi';
import { PermissionGrid } from '../../roles/components/PermissionGrid';
import { roleService } from '../../roles/services/roleService';
import type { AccountRole } from '../../roles/types/roleTypes';
import { mergePermissions } from '../utils/effectivePermissions';

/** What a user can do: the permissions of all their roles together. `roles` must be a stable array. */
export function EffectivePermissions({ roles }: { roles: AccountRole[] }) {
  const fetchPermissions = useCallback(
    (signal: AbortSignal) =>
      Promise.all(roles.map(async (role) => ({ role, permissions: await roleService.getPermissions(role.id, signal) }))).then(mergePermissions),
    [roles],
  );
  const { data, isLoading, error } = useApi(fetchPermissions);

  if (isLoading) return <LinesSkeleton />;
  if (error || !data) return <Alert severity="error">{error?.message ?? 'Permissions could not be loaded.'}</Alert>;
  if (data.length === 0) return <EmptyState title="No permissions" description="None of this user's roles has permissions yet." />;
  return <PermissionGrid permissions={data.map((p) => ({ ...p, note: `From ${p.roleNames.join(', ')}` }))} />;
}
