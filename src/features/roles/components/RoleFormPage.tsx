import { useCallback, useState } from 'react';
import { generatePath, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alert, Paper, Stack } from '@mui/material';
import { FormField } from '../../../shared/components/FormField/FormField';
import { Button } from '../../../shared/components/Button/Button';
import { ContentSkeleton } from '../../../core/components/Skeleton/Skeleton';
import { PageHeader } from '../../../shared/components/PageHeader/PageHeader';
import { useApi } from '../../../shared/hooks/useApi';
import { useFormValidation } from '../../../shared/hooks/useFormValidation';
import { rules, type Schema } from '../../../core/services/validationService';
import { notificationService } from '../../../core/services/notificationService';
import { normalizeApiError } from '../../../core/interceptors/errorInterceptor';
import { saveErrorMessage, textOrNull } from '../../../core/utils/formErrorUtils';
import { SOFT_BUTTON_TYPE } from '../../../core/constants/themeConstants';
import { ROUTES } from '../../../core/constants/appConstants';
import { roleService } from '../services/roleService';
import { CUSTOM_ROLE_CODE, isBuiltInRole } from '../utils/accountRoleUtils';
import type { AccountRole, RoleFormValues } from '../types/roleTypes';

const schema: Schema<RoleFormValues> = {
  name: [rules.required('Role name is required.'), rules.maxLength(100)],
  description: [rules.maxLength(255)],
};
// The backend ignores an empty description, so clearing one would look saved without being saved.
const keepDescriptionSchema: Schema<RoleFormValues> = {
  ...schema,
  description: [rules.required('A description can be changed, but not cleared.'), rules.maxLength(255)],
};

const detailsPath = (role: AccountRole) => generatePath(ROUTES.ROLE_DETAILS, { id: String(role.id) });

/** /roles/new and /roles/:id/edit. Edit loads the role first. */
export default function RoleFormPage() {
  const { id } = useParams();
  return id ? <EditRole id={id} /> : <RoleForm />;
}

function EditRole({ id }: { id: string }) {
  const fetchRole = useCallback((signal: AbortSignal) => roleService.get(id, signal), [id]);
  const { data, isLoading, error } = useApi(fetchRole);

  if (isLoading) return <ContentSkeleton />;
  if (error || !data) return <Alert severity="error">{error?.message ?? 'Role not found.'}</Alert>;
  if (isBuiltInRole(data)) return <Alert severity="info">Built-in roles cannot be changed. Create a role instead.</Alert>;
  return <RoleForm role={data} />;
}

function RoleForm({ role }: { role?: AccountRole }) {
  const navigate = useNavigate();
  // The page that opened the form (the list passes it); otherwise editing returns to the details page.
  const from = (useLocation().state as { from?: string } | null)?.from;
  const { values, errors, setErrors, handleChange, handleSubmit } = useFormValidation<RoleFormValues>(
    { name: role?.name ?? '', description: role?.description ?? '' },
    role?.description ? keepDescriptionSchema : schema,
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const onSubmit = handleSubmit(async (form) => {
    setSaving(true);
    setFormError(null);
    const body = { name: form.name.trim(), description: textOrNull(form.description) };
    try {
      if (role) {
        await roleService.update({ id: role.id, ...body });
        notificationService.success('Role updated.');
        navigate(from ?? detailsPath(role));
      } else {
        const created = await roleService.create({ ...body, code: CUSTOM_ROLE_CODE });
        notificationService.success('Role created. Now choose its permissions.');
        navigate(detailsPath(created));
      }
    } catch (e) {
      const error = normalizeApiError(e);
      setErrors(error.fieldErrors);
      setFormError(saveErrorMessage(error));
      setSaving(false);
    }
  });

  return (
    <Stack spacing={3}>
      <PageHeader title={role ? `Edit ${role.name}` : 'Create role'} backTo={from ?? (role ? detailsPath(role) : ROUTES.ROLES)} />

      <Paper variant="outlined" component="form" noValidate onSubmit={onSubmit} sx={{ p: { xs: 2, md: 3 }, maxWidth: 720 }}>
        {formError && <Alert severity="error" role="alert" sx={{ mb: 3 }}>{formError}</Alert>}
        <Stack spacing={2}>
          <FormField name="name" label="Role name" value={values.name} onChange={handleChange} error={errors.name}
            margin="none" required autoFocus helperText="Unique in your account, e.g. Project editor" />
          <FormField name="description" label="Description" value={values.description} onChange={handleChange} error={errors.description}
            margin="none" multiline minRows={2} helperText="What people with this role do." />
          {!role && <Alert severity="info">A new role starts without permissions. You choose them in the next step.</Alert>}
        </Stack>
        <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mt: 3 }}>
          <Button kind={SOFT_BUTTON_TYPE} onClick={() => navigate(-1)} disabled={saving}>Cancel</Button>
          <Button type="submit" loading={saving}>{role ? 'Save changes' : 'Create role'}</Button>
        </Stack>
      </Paper>
    </Stack>
  );
}
