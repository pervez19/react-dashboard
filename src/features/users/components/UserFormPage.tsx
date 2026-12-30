import { useCallback, useState } from 'react';
import { generatePath, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Grid, Paper, Stack, Typography } from '@mui/material';
import { FormField } from '../../../shared/components/FormField/FormField';
import { Button } from '../../../shared/components/Button/Button';
import { CheckboxList } from '../../../shared/components/CheckboxList/CheckboxList';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog/ConfirmDialog';
import { ContentSkeleton, LinesSkeleton } from '../../../core/components/Skeleton/Skeleton';
import { PageHeader } from '../../../shared/components/PageHeader/PageHeader';
import { useApi } from '../../../shared/hooks/useApi';
import { useAuth } from '../../../shared/hooks/useAuth';
import { useFormValidation } from '../../../shared/hooks/useFormValidation';
import { rules, type Schema } from '../../../core/services/validationService';
import { notificationService } from '../../../core/services/notificationService';
import { normalizeApiError } from '../../../core/interceptors/errorInterceptor';
import { saveErrorMessage } from '../../../core/utils/formErrorUtils';
import { SOFT_BUTTON_TYPE } from '../../../core/constants/themeConstants';
import { ROUTES } from '../../../core/constants/appConstants';
import { useRoles } from '../../roles/hooks/useRoles';
import { userService } from '../services/userService';
import { SUPER_ADMIN_CODE, describeChanges, isBuiltInRole } from '../../roles/utils/accountRoleUtils';
import type { AccountRole } from '../../roles/types/roleTypes';
import { canManageUser, isSelf } from '../utils/userUtils';
import type { ManagedUser, UserFormValues } from '../types/userTypes';

// Same rules as the backend (UserDTO, SignupDTO); the password rule is the stricter one of the register page.
const editSchema: Schema<UserFormValues> = {
  name: [rules.required('Name is required.'), rules.pattern(/^.{2,}$/, 'Use at least 2 characters.'), rules.maxLength(100)],
};
const createSchema: Schema<UserFormValues> = {
  ...editSchema,
  email: [rules.required('Email is required.'), rules.email(), rules.maxLength(254)],
  password: [rules.required('Password is required.'), rules.strongPassword()],
  confirmPassword: [rules.required('Please confirm the password.'), rules.matches('password', 'Passwords do not match.')],
};

// The backend's own 403 text is never shown, so say what the usual reason is.
const NOT_ALLOWED = 'You are not allowed to do this. You can only assign roles whose permissions you all have yourself.';

/** /users/new and /users/:id/edit. Edit loads the user first. */
export default function UserFormPage() {
  const { id } = useParams();
  return id ? <EditUser id={id} /> : <UserForm />;
}

function EditUser({ id }: { id: string }) {
  const { isSuperAdmin } = useAuth();
  const fetchUser = useCallback((signal: AbortSignal) => userService.get(id, signal), [id]);
  const { data, isLoading, error } = useApi(fetchUser);

  if (isLoading) return <ContentSkeleton />;
  if (error || !data) return <Alert severity="error">{error?.message ?? 'User not found.'}</Alert>;
  if (!canManageUser(data, isSuperAdmin)) return <Alert severity="warning">Only a Super Admin can change a Super Admin user.</Alert>;
  return <UserForm user={data} />;
}

function UserForm({ user }: { user?: ManagedUser }) {
  const navigate = useNavigate();
  // The page that opened the form (the list passes it); otherwise editing returns to the details page.
  const from = (useLocation().state as { from?: string } | null)?.from;
  const { user: me } = useAuth();
  const { roles, canReadRoles, isLoading: rolesLoading, error: rolesError } = useRoles();
  const { values, errors, setErrors, handleChange, handleSubmit } = useFormValidation<UserFormValues>(
    { name: user?.name ?? '', email: user?.email ?? '', password: '', confirmPassword: '' },
    user ? editSchema : createSchema,
  );
  const currentRoleIds = user?.roleIds ?? [];
  const [roleIds, setRoleIds] = useState<number[]>(currentRoleIds);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const roleChanges = describeChanges(roles, currentRoleIds, roleIds);
  // Nobody changes their own roles: it could raise their rights or lock them out (the backend checks this too).
  const rolesLocked = !!user && isSelf(user, me?.email);

  const save = async (form: UserFormValues) => {
    setSaving(true);
    setFormError(null);
    const name = form.name.trim();
    try {
      if (user) {
        // Roles first: they are what the backend can refuse, and then nothing has been saved yet.
        if (roleChanges) await userService.setRoles(user.id, roleIds);
        await userService.update(user.id, { name, email: user.email });
      } else await userService.create({ name, email: form.email.trim(), password: form.password, roleIds });
      notificationService.success(user ? 'User updated.' : 'User created.');
      navigate(user ? (from ?? generatePath(ROUTES.USER_DETAILS, { id: String(user.id) })) : ROUTES.USERS);
    } catch (e) {
      const error = normalizeApiError(e);
      setErrors(error.fieldErrors);
      setFormError(error.status === 403 ? NOT_ALLOWED : saveErrorMessage(error));
      setSaving(false);
      setConfirming(false);
    }
  };

  // Changing someone's access, or creating a user with a built-in role, is confirmed first.
  const needsConfirm = roleChanges !== '' && (!!user || roles.some((role) => roleIds.includes(role.id) && isBuiltInRole(role)));
  const onSubmit = handleSubmit((form) => (needsConfirm ? setConfirming(true) : save(form)));

  const toItem = (role: AccountRole) => {
    const description = role.description || (isBuiltInRole(role) ? 'Built-in role' : 'No description');
    return { id: role.id, label: role.name, description, disabled: rolesLocked };
  };
  // An account has one Super Admin, so that role is offered to nobody; it shows only for a user who already has it.
  // The Super Admin's own page lists only the Super Admin and Admin roles.
  const isSuperAdminUser = !!user?.roles.includes(SUPER_ADMIN_CODE);
  const shownRoles = roles.filter((role) =>
    role.code === SUPER_ADMIN_CODE ? currentRoleIds.includes(role.id) : !isSuperAdminUser || role.code === 'ROLE_ADMIN');

  const field = (name: keyof UserFormValues & string, label: string) => ({
    name,
    label,
    value: values[name],
    onChange: handleChange,
    error: errors[name],
    margin: 'none' as const,
  });

  const renderRoles = () => {
    if (!canReadRoles) return <Alert severity="info">You need permission to view roles before you can assign them.</Alert>;
    if (rolesLoading) return <LinesSkeleton />;
    if (rolesError) return <Alert severity="error">Roles could not be loaded. {rolesError.message}</Alert>;
    return (
      <Stack spacing={1}>
        {rolesLocked && <Alert severity="info">You cannot change your own roles.</Alert>}
        {!user && <Typography variant="body2" color="text.secondary">Without a role, the user can sign in but has no permissions.</Typography>}
        {shownRoles.length > 0
          ? <CheckboxList label="Roles" items={shownRoles.map(toItem)} selected={roleIds} onChange={setRoleIds} />
          : <Typography variant="body2" color="text.secondary">There are no roles to assign yet.</Typography>}
      </Stack>
    );
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title={user ? `Edit ${user.name}` : 'Create user'}
        backTo={from ?? (user ? generatePath(ROUTES.USER_DETAILS, { id: String(user.id) }) : ROUTES.USERS)}
      />

      <Paper variant="outlined" component="form" noValidate onSubmit={onSubmit} sx={{ p: { xs: 2, md: 3 } }}>
        {formError && <Alert severity="error" role="alert" sx={{ mb: 3 }}>{formError}</Alert>}

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormField {...field('name', 'Full name')} required autoFocus autoComplete="off" />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormField {...field('email', 'Email')} type="email" required={!user} disabled={!!user} autoComplete="off"
              helperText={user ? 'The email cannot be changed.' : 'Used to sign in.'} />
          </Grid>
          {!user && (
            <>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormField {...field('password', 'Password')} type="password" required autoComplete="new-password"
                  helperText="At least 8 characters, with upper- and lower-case letters and a number." />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormField {...field('confirmPassword', 'Confirm password')} type="password" required autoComplete="new-password" />
              </Grid>
            </>
          )}
        </Grid>

        <Box sx={{ mt: 3 }}>{renderRoles()}</Box>

        <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mt: 3 }}>
          <Button kind={SOFT_BUTTON_TYPE} onClick={() => navigate(-1)} disabled={saving}>Cancel</Button>
          <Button type="submit" loading={saving}>{user ? 'Save changes' : 'Create user'}</Button>
        </Stack>
      </Paper>

      <ConfirmDialog
        open={confirming}
        title={user ? `Change roles of ${user.name}` : 'Assign roles'}
        message={`${roleChanges}${user && currentRoleIds.some((id) => !roleIds.includes(id)) ? `\n\n${user.name} is signed out and must sign in again.` : ''}`}
        confirmLabel={user ? 'Save roles' : 'Create user'}
        loading={saving}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void save(values)}
      />
    </Stack>
  );
}
