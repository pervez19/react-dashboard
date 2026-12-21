import { useCallback, useState, type FormEvent } from 'react';
import { Alert, MenuItem, Stack } from '@mui/material';
import { Modal } from '../../../shared/components/Modal/Modal';
import { Button } from '../../../shared/components/Button/Button';
import { FormField } from '../../../shared/components/FormField/FormField';
import { humanize } from '../../../shared/components/Report';
import { notificationService } from '../../../core/services/notificationService';
import { normalizeApiError } from '../../../core/interceptors/errorInterceptor';
import { saveErrorMessage, textOrNull } from '../../../core/utils/formErrorUtils';
import { SOFT_BUTTON_TYPE } from '../../../core/constants/themeConstants';
import type { FieldErrors } from '../../../shared/types/sharedTypes';
import { useAuth } from '../../../shared/hooks/useAuth';
import { partnerService } from '../../partners/services/partnerService';
import { projectService } from '../../projects/services/projectService';
import { partnerProjectService } from '../services/partnerProjectService';
import { RELATIONSHIP_TYPES, type Assignment, type PickerOption } from '../types/partnerProjectTypes';
import { EntityPicker } from './EntityPicker';

const REMARKS_MAX = 500;
const PICKER_PAGE = { size: 20, sortDirection: 'ASC' } as const;

// The "en-CA" locale formats dates as yyyy-MM-dd, in the user's own time zone.
const today = () => new Date().toLocaleDateString('en-CA');

interface AssignmentDialogProps {
  /** Set when editing; partner and project can't be changed then. */
  assignment?: Assignment;
  /** Pre-selected and locked partner (e.g. on the partner's page). */
  partner?: PickerOption;
  /** Pre-selected and locked project (e.g. on the project's page). */
  project?: PickerOption;
  onClose: () => void;
  onSaved: () => void;
}

/**
 * Assign a partner to a project, or edit an assignment.
 * Render it only while open, so every opening starts with fresh values.
 */
export function AssignmentDialog({ assignment, partner: fixedPartner, project: fixedProject, onClose, onSaved }: AssignmentDialogProps) {
  const editing = !!assignment;
  const { accountId } = useAuth();

  // useCallback so the pickers don't search again on every render
  const searchPartners = useCallback(
    (text: string, signal: AbortSignal) =>
      partnerService
        .list(accountId, { ...PICKER_PAGE, search: text, sortBy: 'organizationName' }, signal)
        .then((page) => page.content.map((p) => ({ id: p.id, label: `${p.organizationName} (${p.organizationCode})` }))),
    [accountId],
  );
  const searchProjects = useCallback(
    (text: string, signal: AbortSignal) =>
      projectService
        .list(accountId, { ...PICKER_PAGE, search: text, sortBy: 'projectName' }, signal)
        .then((page) => page.content.map((p) => ({ id: p.id, label: `${p.projectName} (${p.projectCode})` }))),
    [accountId],
  );
  const [partner, setPartner] = useState<PickerOption | null>(
    assignment ? { id: assignment.partnerId, label: `${assignment.partnerName} (${assignment.partnerCode})` } : fixedPartner ?? null,
  );
  const [project, setProject] = useState<PickerOption | null>(
    assignment ? { id: assignment.projectId, label: `${assignment.projectName} (${assignment.projectCode})` } : fixedProject ?? null,
  );
  const [relationshipType, setRelationshipType] = useState<string>(assignment?.relationshipType ?? '');
  const [assignedDate, setAssignedDate] = useState(assignment?.assignedDate ?? today());
  const [remarks, setRemarks] = useState(assignment?.remarks ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const validate = (): FieldErrors => {
    const found: FieldErrors = {};
    if (!partner) found.partnerId = 'Choose a partner.';
    if (!project) found.projectId = 'Choose a project.';
    if (!relationshipType) found.relationshipType = 'Choose a relationship type.';
    if (remarks.trim().length > REMARKS_MAX) found.remarks = `Use at most ${REMARKS_MAX} characters.`;
    return found;
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0 || !partner || !project) return;

    setSaving(true);
    setFormError(null);
    const body = { relationshipType, assignedDate: assignedDate || null, remarks: textOrNull(remarks) };
    try {
      if (editing) {
        await partnerProjectService.update(accountId, partner.id, project.id, body);
        notificationService.success('Assignment updated.');
      } else {
        await partnerProjectService.assign(accountId, partner.id, project.id, body);
        notificationService.success('Partner assigned to the project.');
      }
      onSaved();
    } catch (e) {
      const error = normalizeApiError(e);
      setErrors(error.fieldErrors);
      setFormError(saveErrorMessage(error));
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={editing ? 'Edit assignment' : 'Assign partner to project'}
      onClose={() => !saving && onClose()}
      actions={
        <>
          <Button kind={SOFT_BUTTON_TYPE} onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" form="assignment-form" loading={saving}>{editing ? 'Save changes' : 'Assign'}</Button>
        </>
      }
    >
      <Stack component="form" id="assignment-form" noValidate onSubmit={save} spacing={1}>
        {formError && <Alert severity="error" role="alert">{formError}</Alert>}
        <EntityPicker label="Partner" value={partner} onChange={setPartner} search={searchPartners}
          disabled={editing || !!fixedPartner} error={errors.partnerId} />
        <EntityPicker label="Project" value={project} onChange={setProject} search={searchProjects}
          disabled={editing || !!fixedProject} error={errors.projectId} />
        <FormField select label="Relationship type" required value={relationshipType}
          onChange={(e) => setRelationshipType(e.target.value)} error={errors.relationshipType}>
          {RELATIONSHIP_TYPES.map((type) => <MenuItem key={type} value={type}>{humanize(type)}</MenuItem>)}
        </FormField>
        <FormField type="date" label="Assigned date" value={assignedDate} onChange={(e) => setAssignedDate(e.target.value)}
          error={errors.assignedDate} slotProps={{ inputLabel: { shrink: true } }} />
        <FormField label="Remarks" multiline minRows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)}
          error={errors.remarks} helperText={`${remarks.trim().length}/${REMARKS_MAX}`} />
      </Stack>
    </Modal>
  );
}
