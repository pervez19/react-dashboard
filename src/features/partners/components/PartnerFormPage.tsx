import { useCallback, useState } from 'react';
import { generatePath, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alert, Grid, MenuItem, Paper, Stack } from '@mui/material';
import { FormField } from '../../../shared/components/FormField/FormField';
import { Button } from '../../../shared/components/Button/Button';
import { ContentSkeleton } from '../../../core/components/Skeleton/Skeleton';
import { PageHeader } from '../../../shared/components/PageHeader/PageHeader';
import { humanize } from '../../../shared/components/Report';
import { useApi } from '../../../shared/hooks/useApi';
import { useFormValidation } from '../../../shared/hooks/useFormValidation';
import { rules, type Schema } from '../../../core/services/validationService';
import { notificationService } from '../../../core/services/notificationService';
import { normalizeApiError } from '../../../core/interceptors/errorInterceptor';
import { saveErrorMessage, textOrNull } from '../../../core/utils/formErrorUtils';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { SOFT_BUTTON_TYPE } from '../../../core/constants/themeConstants';
import { ROUTES } from '../../../core/constants/appConstants';
import { useAuth } from '../../../shared/hooks/useAuth';
import { partnerService } from '../services/partnerService';
import { ORGANIZATION_TYPES, PARTNER_STATUSES, type Partner, type PartnerFormValues } from '../types/partnerTypes';

const CODE_PATTERN = /^[A-Za-z0-9_-]+$/;

// Same rules as the backend (API.md), so most mistakes are caught before saving.
const schema: Schema<PartnerFormValues> = {
  organizationName: [rules.required('Organization name is required.'), rules.maxLength(150)],
  organizationCode: [
    rules.required('Organization code is required.'),
    rules.maxLength(50),
    rules.pattern(CODE_PATTERN, 'Use letters, digits, "-" or "_" only.'),
  ],
  organizationType: [rules.required('Choose an organization type.')],
  status: [rules.required('Choose a status.')],
  description: [rules.maxLength(1000)],
  contactPerson: [rules.maxLength(100)],
  email: [rules.email(), rules.maxLength(150)],
  phone: [rules.maxLength(30)],
  address: [rules.maxLength(500)],
  country: [rules.maxLength(100)],
  website: [rules.maxLength(255)],
};

function toFormValues(partner?: Partner): PartnerFormValues {
  return {
    organizationName: partner?.organizationName ?? '',
    organizationCode: partner?.organizationCode ?? '',
    organizationType: partner?.organizationType ?? '',
    status: partner?.status ?? 'ACTIVE',
    description: partner?.description ?? '',
    contactPerson: partner?.contactPerson ?? '',
    email: partner?.email ?? '',
    phone: partner?.phone ?? '',
    address: partner?.address ?? '',
    country: partner?.country ?? '',
    website: partner?.website ?? '',
  };
}

/** /partners/new and /partners/:id/edit. Edit loads the partner first. */
export default function PartnerFormPage() {
  const { id } = useParams();
  return id ? <EditPartner id={id} /> : <PartnerForm />;
}

function EditPartner({ id }: { id: string }) {
  const { accountId } = useAuth();
  const fetchPartner = useCallback((signal: AbortSignal) => partnerService.get(accountId, id, signal), [accountId, id]);
  const { data, isLoading, error, reload } = useApi(fetchPartner);

  if (isLoading) return <ContentSkeleton />;
  if (error || !data) return <Alert severity="error">{error?.message ?? 'Partner not found.'}</Alert>;
  return <PartnerForm partner={data} onReload={reload} />;
}

function PartnerForm({ partner, onReload }: { partner?: Partner; onReload?: () => void }) {
  const navigate = useNavigate();
  // The page that opened the form (the list passes it); otherwise editing returns to the details page.
  const from = (useLocation().state as { from?: string } | null)?.from;
  const { accountId } = useAuth();
  const { values, errors, setErrors, handleChange, handleSubmit } = useFormValidation(toFormValues(partner), schema);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);

  const onSubmit = handleSubmit(async (form) => {
    setSaving(true);
    setFormError(null);
    const body = {
      organizationName: form.organizationName.trim(),
      organizationCode: form.organizationCode.trim(),
      organizationType: form.organizationType,
      status: form.status,
      description: textOrNull(form.description),
      contactPerson: textOrNull(form.contactPerson),
      email: textOrNull(form.email),
      phone: textOrNull(form.phone),
      address: textOrNull(form.address),
      country: textOrNull(form.country),
      website: textOrNull(form.website),
      version: partner?.version,
    };
    try {
      if (partner) await partnerService.update(accountId, partner.id, body);
      else await partnerService.create(accountId, body);
      notificationService.success(partner ? 'Partner updated.' : 'Partner created.');
      navigate(partner ? (from ?? generatePath(ROUTES.PARTNER_DETAILS, { id: String(partner.id) })) : ROUTES.PARTNERS);
    } catch (e) {
      const error = normalizeApiError(e);
      setErrors(error.fieldErrors);
      setFormError(saveErrorMessage(error));
      setIsConflict(error.status === 409);
      setSaving(false);
    }
  });

  const field = (name: keyof PartnerFormValues & string, label: string) => ({
    name,
    label,
    value: values[name],
    onChange: handleChange,
    error: errors[name],
    margin: 'none' as const,
  });

  return (
    <Stack spacing={3}>
      <PageHeader
        title={partner ? `Edit ${partner.organizationName}` : 'Create partner'}
        backTo={from ?? (partner ? generatePath(ROUTES.PARTNER_DETAILS, { id: String(partner.id) }) : ROUTES.PARTNERS)}
      />

      <Paper variant="outlined" component="form" noValidate onSubmit={onSubmit} sx={{ p: { xs: 2, md: 3 } }}>
        {formError && (
          <Alert
            severity="error"
            role="alert"
            sx={{ mb: 3 }}
            action={isConflict && onReload ? <Button kind={ButtonType.TEXT} size="small" onClick={onReload}>Reload</Button> : undefined}
          >
            {formError}
          </Alert>
        )}

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormField {...field('organizationName', 'Organization name')} required autoFocus />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormField {...field('organizationCode', 'Organization code')} required helperText="Unique in your account, e.g. ACME-01" />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormField {...field('organizationType', 'Organization type')} select required>
              {ORGANIZATION_TYPES.map((type) => <MenuItem key={type} value={type}>{humanize(type)}</MenuItem>)}
            </FormField>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormField {...field('status', 'Status')} select required>
              {PARTNER_STATUSES.map((status) => <MenuItem key={status} value={status}>{humanize(status)}</MenuItem>)}
            </FormField>
          </Grid>
          <Grid size={12}>
            <FormField {...field('description', 'Description')} multiline minRows={3} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormField {...field('contactPerson', 'Contact person')} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormField {...field('email', 'Email')} type="email" />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormField {...field('phone', 'Phone')} type="tel" />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormField {...field('website', 'Website')} type="url" placeholder="https://" />
          </Grid>
          <Grid size={{ xs: 12, md: 8 }}>
            <FormField {...field('address', 'Address')} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormField {...field('country', 'Country')} />
          </Grid>
        </Grid>

        <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mt: 3 }}>
          <Button kind={SOFT_BUTTON_TYPE} onClick={() => navigate(-1)} disabled={saving}>Cancel</Button>
          <Button type="submit" loading={saving}>{partner ? 'Save changes' : 'Create partner'}</Button>
        </Stack>
      </Paper>
    </Stack>
  );
}
