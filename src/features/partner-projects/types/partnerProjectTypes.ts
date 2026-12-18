export const RELATIONSHIP_TYPES = ['LEAD_PARTNER', 'IMPLEMENTING_PARTNER', 'FUNDING_PARTNER', 'COLLABORATING_PARTNER'] as const;
export const ASSIGNMENT_STATUSES = ['ACTIVE', 'REMOVED'] as const;

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

/** A partner's participation in a project, as returned by the API. */
export interface Assignment {
  id: number;
  partnerId: number;
  partnerName: string;
  partnerCode: string;
  projectId: number;
  projectName: string;
  projectCode: string;
  relationshipType: RelationshipType;
  assignedDate: string;
  remarks: string | null;
  status: AssignmentStatus;
  createdBy: string | null;
  createdAt: number;
  updatedAt: number;
}

/** Body of POST / PUT /v1/partners/{partnerId}/projects/{projectId}. */
export interface AssignmentRequest {
  relationshipType: string;
  assignedDate: string | null;
  remarks: string | null;
}

/** An option of the partner / project pickers. */
export interface PickerOption {
  id: number;
  label: string;
}
