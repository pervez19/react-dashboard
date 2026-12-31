import { Box, Checkbox, FormControlLabel, Grid, Paper, Typography } from '@mui/material';
import type { Permission } from '../types/roleTypes';
import { groupPermissions } from '../utils/permissionGroups';

interface PermissionPickerProps {
  permissions: Permission[];
  selected: number[];
  onChange: (selected: number[]) => void;
  /** Permissions that cannot be changed. */
  isLocked: (permission: Permission) => boolean;
}

/** Permissions in groups: tick a group to take everything in it, or tick permissions one by one. */
export function PermissionPicker({ permissions, selected, onChange, isLocked }: PermissionPickerProps) {
  const setChecked = (ids: number[], checked: boolean) => {
    const others = selected.filter((id) => !ids.includes(id));
    onChange(checked ? [...others, ...ids] : others);
  };

  return (
    <Grid container spacing={1.5}>
      {groupPermissions(permissions).map((group) => {
        const ids = group.permissions.map((permission) => permission.id);
        const changeableIds = group.permissions.filter((permission) => !isLocked(permission)).map((permission) => permission.id);
        const count = ids.filter((id) => selected.includes(id)).length;
        const allChangeableSelected = changeableIds.every((id) => selected.includes(id));

        return (
          <Grid key={group.name} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Paper variant="outlined" role="group" aria-label={`${group.name} permissions`} sx={{ height: '100%', overflow: 'hidden' }}>
              <Box sx={{ px: 1, bgcolor: 'action.hover', borderBottom: 1, borderColor: 'divider' }}>
                <FormControlLabel
                  sx={{ mx: 0 }}
                  disabled={changeableIds.length === 0}
                  control={
                    <Checkbox
                      size="small"
                      checked={count === ids.length}
                      indeterminate={count > 0 && count < ids.length}
                      onChange={() => setChecked(changeableIds, !allChangeableSelected)}
                    />
                  }
                  label={
                    <Typography variant="body2" fontWeight={600}>
                      {group.name}{' '}
                      <Typography component="span" variant="caption" color="text.secondary">{count} of {ids.length}</Typography>
                    </Typography>
                  }
                />
              </Box>
              <Box sx={{ px: 1, py: 0.5 }}>
                {group.permissions.map((permission) => (
                  <FormControlLabel
                    key={permission.id}
                    disabled={isLocked(permission)}
                    sx={{ display: 'flex', alignItems: 'flex-start', mx: 0 }}
                    control={
                      <Checkbox
                        size="small"
                        checked={selected.includes(permission.id)}
                        onChange={(e) => setChecked([permission.id], e.target.checked)}
                      />
                    }
                    label={
                      <Box sx={{ pt: 0.875 }}>
                        <Typography variant="body2" fontWeight={500}>{permission.name}</Typography>
                        <Typography variant="caption" color="text.secondary" component="p">
                          {isLocked(permission)
                            ? 'You can only give permissions that you have yourself.'
                            : permission.description || permission.value}
                        </Typography>
                      </Box>
                    }
                  />
                ))}
              </Box>
            </Paper>
          </Grid>
        );
      })}
    </Grid>
  );
}
