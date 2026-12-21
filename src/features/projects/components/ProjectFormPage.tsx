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
import { rules, type Rule, type Schema } from '../../../core/services/validationService';
import { notificationService } from '../../../core/services/notificationService';
import { normalizeApiError } from '../../../core/interceptors/errorInterceptor';
import { saveErrorMessage, textOrNull } from '../../../core/utils/formErrorUtils';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { SOFT_BUTTON_TYPE } from '../../../core/constants/themeConstants';
import { ROUTES } from '../../../core/constants/appConstants';
import { useAuth } from '../../../shared/hooks/useAuth';
import { projectService } from '../services/projectService';
import { PROJECT_STATUSES, type Project, type ProjectFormValues } from '../types/projectTypes';

const CODE_PATTERN = /^[A-Za-z0-9_-]+$/;

// "yyyy-MM-dd" strings compare correctly as plain text.
const endNotBeforeStart: Rule<ProjectFormValues> = (endDate, values) =>
  endDate && values.startDate && endDate < values.startDate ? 'End date cannot be before the start date.' : undefined;

const validBudget: Rule<ProjectFormValues> = (budget) => {
  if (!budget.trim()) return undefined;
  const amount = Number(budget);
  if (!Number.isFinite(amount)) return 'Enter a number.';
  return amount < 0 ? 'Budget cannot be negative.' : undefined;
};

// Same rules as the backend (API.md), so most mistakes are caught before saving.
const schema: Schema<ProjectFormValues> = {
  projectName: [rules.required('Project name is required.'), rules.maxLength(150)],
  projectCode: [
    rules.required('Project code is required.'),
    rules.maxLength(50),
    rules.pattern(CODE_PATTERN, 'Use letters, digits, "-" or "_" only.'),
  ],
  status: [rules.required('Choose a status.')],
  startDate: [rules.required('Start date is required.')],
  endDate: [endNotBeforeStart],
  budget: [validBudget],
  fundingSource: [rules.maxLength(150)],
  location: [rules.maxLength(255)],
  description: [rules.maxLength(1000)],
};

function toFormValues(project?: Project): ProjectFormValues {
  return {
    projectName: project?.projectName ?? '',
    projectCode: project?.projectCode ?? '',
    status: project?.status ?? 'PLANNED',
    startDate: project?.startDate ?? '',
    endDate: project?.endDate ?? '',
    budget: project?.budget === null || project?.budget === undefined ? '' : String(project.budget),
    fundingSource: project?.fundingSource ?? '',
    location: project?.location ?? '',
    description: project?.description ?? '',
  };
}

/** /projects/new and /projects/:id/edit. Edit loads the project first. */
export default function ProjectFormPage() {
  const { id } = useParams();
  return id ? <EditProject id={id} /> : <ProjectForm />;
}

function EditProject({ id }: { id: string }) {
  const { accountId } = useAuth();
  const fetchProject = useCallback((signal: AbortSignal) => projectService.get(accountId, id, signal), [accountId, id]);
  const { data, isLoading, error, reload } = useApi(fetchProject);

  if (isLoading) return <ContentSkeleton />;
  if (error || !data) return <Alert severity="error">{error?.message ?? 'Project not found.'}</Alert>;
  return <ProjectForm project={data} onReload={reload} />;
}

function ProjectForm({ project, onReload }: { project?: Project; onReload?: () => void }) {
  const navigate = useNavigate();
  // The page that opened the form (the list passes it); otherwise editing returns to the details page.
  const from = (useLocation().state as { from?: string } | null)?.from;
  const { accountId } = useAuth();
  const { values, errors, setErrors, handleChange, handleSubmit } = useFormValidation(toFormValues(project), schema);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);

  const onSubmit = handleSubmit(async (form) => {
    setSaving(true);
    setFormError(null);
    const body = {
      projectName: form.projectName.trim(),
      projectCode: form.projectCode.trim(),
      status: form.status,
      startDate: form.startDate,
      endDate: form.endDate || null,
      budget: form.budget.trim() ? Number(form.budget) : null,
      fundingSource: textOrNull(form.fundingSource),
      location: textOrNull(form.location),
      description: textOrNull(form.description),
      version: project?.version,
    };
    try {
      const saved = project ? await projectService.update(accountId, project.id, body) : await projectService.create(accountId, body);
      notificationService.success(project ? 'Project updated.' : 'Project created.');
      navigate((project && from) ?? generatePath(ROUTES.PROJECT_DETAILS, { id: String(saved.id) }));
    } catch (e) {
      const error = normalizeApiError(e);
      setErrors(error.fieldErrors);
      setFormError(saveErrorMessage(error));
      setIsConflict(error.status === 409);
      setSaving(false);
    }
  });

  const field = (name: keyof ProjectFormValues & string, label: string) => ({
    name,
    label,
    value: values[name],
    onChange: handleChange,
    error: errors[name],
    margin: 'none' as const,
  });
  const dateLabel = { inputLabel: { shrink: true } };

  return (
    <Stack spacing={3}>
      <PageHeader
        title={project ? `Edit ${project.projectName}` : 'Create project'}
        backTo={from ?? (project ? generatePath(ROUTES.PROJECT_DETAILS, { id: String(project.id) }) : ROUTES.PROJECTS)}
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
            <FormField {...field('projectName', 'Project name')} required autoFocus />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormField {...field('projectCode', 'Project code')} required helperText="Unique in your account, e.g. PRJ-2025-01" />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormField {...field('status', 'Status')} select required>
              {PROJECT_STATUSES.map((status) => <MenuItem key={status} value={status}>{humanize(status)}</MenuItem>)}
            </FormField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <FormField {...field('startDate', 'Start date')} type="date" required slotProps={dateLabel} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <FormField {...field('endDate', 'End date')} type="date" slotProps={{ ...dateLabel, htmlInput: { min: values.startDate || undefined } }} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormField {...field('budget', 'Budget')} type="number" slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormField {...field('fundingSource', 'Funding source')} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormField {...field('location', 'Location')} />
          </Grid>
          <Grid size={12}>
            <FormField {...field('description', 'Description')} multiline minRows={3} />
          </Grid>
        </Grid>

        <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mt: 3 }}>
          <Button kind={SOFT_BUTTON_TYPE} onClick={() => navigate(-1)} disabled={saving}>Cancel</Button>
          <Button type="submit" loading={saving}>{project ? 'Save changes' : 'Create project'}</Button>
        </Stack>
      </Paper>
    </Stack>
  );
}
