import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { TooltipPopup } from '../../../core/components/TooltipPopup/TooltipPopup';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog/ConfirmDialog';
import { Switch } from '../../../shared/components/Switch/Switch';
import { useAuth } from '../../../shared/hooks/useAuth';
import { notificationService } from '../../../core/services/notificationService';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { SUPER_ADMIN_CODE } from '../../roles/utils/accountRoleUtils';
import { userService } from '../services/userService';
import { isSelf } from '../utils/userUtils';
import type { ManagedUser } from '../types/userTypes';

interface UserStatusSwitchProps {
  user: ManagedUser;
  /** Called after the status was saved, to load the user again. */
  onChanged: () => void;
}

/** Turns a user on or off. Turning off asks first, because it signs the user out. */
export function UserStatusSwitch({ user, onChanged }: UserStatusSwitchProps) {
  const { user: me, hasPermission } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  // Moves at once instead of waiting for the server; follows the user again after every load.
  const [enabled, setEnabled] = useState(user.enabled);
  useEffect(() => setEnabled(user.enabled), [user]);

  // The backend checks these too.
  let lockedReason = '';
  if (user.roles.includes(SUPER_ADMIN_CODE)) lockedReason = 'The Super Admin cannot be deactivated';
  else if (isSelf(user, me?.email)) lockedReason = 'You cannot deactivate yourself';
  else if (!hasPermission(PERMISSIONS.UPDATE_USER)) lockedReason = 'You do not have permission to change this';

  const changeStatus = async (next: boolean) => {
    setConfirming(false);
    setEnabled(next);
    setSaving(true);
    try {
      if (next) await userService.activate(user.id);
      else await userService.deactivate(user.id);
      notificationService.success(`User "${user.name}" ${next ? 'activated' : 'deactivated'}.`);
      onChanged();
    } catch {
      setEnabled(!next); // not saved: slide back; the error interceptor has shown the message
    } finally {
      setSaving(false);
    }
  };

  // Not `disabled` while saving: greying out for a moment would look like a flicker.
  const onSwitch = (next: boolean) => {
    if (saving) return;
    if (next) void changeStatus(true);
    else setConfirming(true);
  };

  return (
    // Clicks here, also in the dialog, must not open the table row around it.
    <Box component="span" onClick={(event) => event.stopPropagation()}>
      <TooltipPopup content={lockedReason}>
        {/* A disabled switch gets no mouse events, so the tooltip is on this box. */}
        <Box component="span" sx={{ display: 'inline-flex' }}>
          <Switch
            label={enabled ? 'Active' : 'Inactive'}
            ariaLabel={`Active status of ${user.name}`}
            checked={enabled}
            disabled={lockedReason !== ''}
            onChange={onSwitch}
          />
        </Box>
      </TooltipPopup>

      <ConfirmDialog
        open={confirming}
        message={`Deactivate ${user.name}? They are signed out and cannot sign in until you activate them again.`}
        confirmLabel="Deactivate"
        onCancel={() => setConfirming(false)}
        onConfirm={() => void changeStatus(false)}
      />
    </Box>
  );
}
