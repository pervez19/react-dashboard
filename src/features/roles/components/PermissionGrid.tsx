import { Box, Grid, Stack, Typography } from '@mui/material';
import type { Permission } from '../types/roleTypes';
import { groupPermissions } from '../utils/permissionGroups';

export interface PermissionGridItem extends Permission {
  /** Shown instead of the description, e.g. where the permission comes from. */
  note?: string;
}

/** Read-only list of permissions in columns, under the name of their group. */
export function PermissionGrid({ permissions }: { permissions: PermissionGridItem[] }) {
  return (
    <Stack spacing={2}>
      {groupPermissions(permissions).map((group) => (
        <Box key={group.name}>
          <Typography variant="subtitle2" component="h3" gutterBottom>{group.name}</Typography>
          <Grid container component="ul" spacing={1.5} sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {group.permissions.map((permission) => (
              <Grid key={permission.id} component="li" size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                <Typography variant="body2" fontWeight={500}>{permission.name}</Typography>
                <Typography variant="caption" color="text.secondary" component="p">
                  {permission.note ?? (permission.description || permission.value)}
                </Typography>
              </Grid>
            ))}
          </Grid>
        </Box>
      ))}
    </Stack>
  );
}
