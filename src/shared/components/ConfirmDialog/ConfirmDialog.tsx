import { Typography } from '@mui/material';
import { Modal } from '../Modal/Modal';
import { Button } from '../Button/Button';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { SOFT_BUTTON_TYPE } from '../../../core/constants/themeConstants';

interface ConfirmDialogProps {
  open: boolean;
  /** Line breaks are kept. */
  message: string;
  title?: string;
  confirmLabel?: string;
  /** Shows a spinner on the confirm button and blocks closing while the action runs. */
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** "Are you sure?" dialog for destructive actions. */
export function ConfirmDialog({
  open, message, title = 'Please confirm', confirmLabel = 'Confirm', loading = false, onConfirm, onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={() => !loading && onCancel()}
      maxWidth="xs"
      actions={
        <>
          <Button kind={SOFT_BUTTON_TYPE} onClick={onCancel} disabled={loading}>Cancel</Button>
          <Button kind={ButtonType.DANGER} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <Typography sx={{ whiteSpace: 'pre-line' }}>{message}</Typography>
    </Modal>
  );
}
