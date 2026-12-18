export const PARTNER_STATUSES = ['ACTIVE', 'INACTIVE', 'SUSPENDED'] as const;
export const ORGANIZATION_TYPES = ['NGO', 'GOVERNMENT', 'PRIVATE', 'ACADEMIC', 'INTERNATIONAL', 'DONOR', 'OTHER'] as const;

export type PartnerStatus = (typeof PARTNER_STATUSES)[number];
export type OrganizationType = (typeof ORGANIZATION_TYPES)[number];

/** A partner as returned by the API. */
export interface Partner {
  id: number;
  organizationName: string;
  organizationCode: string;
  organizationType: OrganizationType;
  status: PartnerStatus;
  description: string | null;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  country: string | null;
  website: string | null;
  version: number;
  createdBy: string | null;
  createdAt: number;
  updatedBy: string | null;
  updatedAt: number;
}

/** Body of POST / PUT /v1/partners. */
export interface PartnerRequest {
  organizationName: string;
  organizationCode: string;
  organizationType: string;
  status: string;
  description: string | null;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  country: string | null;
  website: string | null;
  version?: number;
}

/** The form keeps every field as text. */
export interface PartnerFormValues {
  [field: string]: string;
  organizationName: string;
  organizationCode: string;
  organizationType: string;
  status: string;
  description: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  country: string;
  website: string;
}
