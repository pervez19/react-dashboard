export const PROJECT_STATUSES = ['PLANNED', 'ONGOING', 'COMPLETED', 'ON_HOLD', 'CANCELLED'] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/** A project as returned by the API. Dates are "yyyy-MM-dd". */
export interface Project {
  id: number;
  projectName: string;
  projectCode: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string | null;
  budget: number | null;
  fundingSource: string | null;
  location: string | null;
  description: string | null;
  version: number;
  createdBy: string | null;
  createdAt: number;
  updatedBy: string | null;
  updatedAt: number;
}

/** Body of POST / PUT /v1/projects. */
export interface ProjectRequest {
  projectName: string;
  projectCode: string;
  status: string;
  startDate: string;
  endDate: string | null;
  budget: number | null;
  fundingSource: string | null;
  location: string | null;
  description: string | null;
  version?: number;
}

/** The form keeps every field as text. */
export interface ProjectFormValues {
  [field: string]: string;
  projectName: string;
  projectCode: string;
  status: string;
  startDate: string;
  endDate: string;
  budget: string;
  fundingSource: string;
  location: string;
  description: string;
}
