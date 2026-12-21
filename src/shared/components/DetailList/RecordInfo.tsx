import { Divider, Typography } from '@mui/material';

interface RecordInfoProps {
  createdAt: number;
  createdBy: string | null;
  updatedAt: number;
  updatedBy: string | null;
}

const dateTime = (epochMs: number) => new Date(epochMs).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** "Created <date> by <user> · Last updated <date> by <user>" line at the bottom of a details section. */
export function RecordInfo({ createdAt, createdBy, updatedAt, updatedBy }: RecordInfoProps) {
  return (
    <>
      <Divider sx={{ my: 1.5 }} />
      <Typography variant="caption" color="text.secondary" component="p">
        Created {dateTime(createdAt)} by {createdBy ?? 'unknown'}
        {' · '}
        Last updated {dateTime(updatedAt)} by {updatedBy ?? 'unknown'}
      </Typography>
    </>
  );
}
