import { Stack, Typography, type ChipProps } from '@mui/material';
import { StatusBadge } from '../../../shared/components/StatusBadge/StatusBadge';
import type { AccountRole, RoleCode } from '../types/roleTypes';

const ROLE_COLORS: Record<RoleCode, ChipProps['color']> = {
  ROLE_SUPER_ADMIN: 'primary',
  ROLE_ADMIN: 'info',
  ROLE_MODERATOR: 'default',
};

export function RoleBadges({ roles }: { roles: AccountRole[] }) {
  if (roles.length === 0) return <Typography variant="body2" color="text.secondary">No role</Typography>;
  return (
    <Stack direction="row" useFlexGap flexWrap="wrap" spacing={0.5}>
      {roles.map((role) => <StatusBadge key={role.id} label={role.name} color={ROLE_COLORS[role.code]} />)}
    </Stack>
  );
}
