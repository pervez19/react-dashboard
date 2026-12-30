import { useCallback, useMemo } from 'react';
import { useApi } from '../../../shared/hooks/useApi';
import { useAuth } from '../../../shared/hooks/useAuth';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { roleService } from '../services/roleService';

/** The account's roles; empty, without calling the API, for users who may not read roles. */
export function useRoles() {
  const canReadRoles = useAuth().hasPermission(PERMISSIONS.READ_ROLES);
  const fetchRoles = useCallback(
    (signal: AbortSignal) => (canReadRoles ? roleService.listAll(signal) : Promise.resolve([])),
    [canReadRoles],
  );
  const { data, isLoading, error } = useApi(fetchRoles);
  const roles = useMemo(() => data ?? [], [data]); // same array between renders, so it can be a hook dependency
  return { roles, canReadRoles, isLoading, error };
}
