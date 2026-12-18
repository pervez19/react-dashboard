import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <Stack alignItems="center" spacing={1} sx={{ py: 4, px: 2, textAlign: 'center', color: 'text.secondary' }}>
      <Box
        aria-hidden
        sx={{
          width: 60,
          height: 60,
          mb: 1,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          color: 'primary.main',
          bgcolor: 'rgba(var(--mui-palette-primary-mainChannel) / 0.08)',
          '& svg': { fontSize: 28 },
        }}
      >
        {icon ?? <InboxOutlinedIcon />}
      </Box>
      <Typography variant="h6" component="h2" color="text.primary" fontWeight={600} sx={{ fontSize: 15 }}>
        {title}
      </Typography>
      {description && <Typography variant="body2" sx={{ maxWidth: 420 }}>{description}</Typography>}
      {action}
    </Stack>
  );
}
