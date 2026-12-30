import { Grid, Typography } from '@mui/material';
import type { Permission } from '../types/roleTypes';

export interface PermissionGridItem extends Permission {
  /** Shown instead of the description, e.g. where the permission comes from. */
  note?: string;
}

/** Read-only list of permissions in columns. */
export function PermissionGrid({ permissions }: { permissions: PermissionGridItem[] }) {
  return (
    <Grid container component="ul" spacing={1.5} sx={{ m: 0, p: 0, listStyle: 'none' }}>
      {permissions.map((permission) => (
        <Grid key={permission.id} component="li" size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
          <Typography variant="body2" fontWeight={500}>{permission.name}</Typography>
          <Typography variant="caption" color="text.secondary" component="p">
            {permission.note ?? (permission.description || permission.value)}
          </Typography>
        </Grid>
      ))}
    </Grid>
  );
}
