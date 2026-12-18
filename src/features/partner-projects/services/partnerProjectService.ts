import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse, Page } from '../../../shared/types/sharedTypes';
import type { Assignment, AssignmentRequest } from '../types/partnerProjectTypes';

type ListParams = Record<string, string | number>;

// Assign/update errors are shown inside the dialog, so no global error toast for them.
const FORM_CALL = { skipErrorNotification: true } as const;

const getPage = (url: string, params: ListParams, signal?: AbortSignal) =>
  apiService.get<ApiResponse<Page<Assignment>>>(url, { params, signal }).then((r) => r.data);

// Multi-tenant, like authentication-services: accountId in the URL (reads, remove) or in the body (assign, update).
export const partnerProjectService = {
  /** Every assignment of the account (filters: partnerId, projectId, relationshipType, status). */
  list: (accountId: string, params: ListParams, signal?: AbortSignal) =>
    getPage(`${API_URLS.PARTNER_PROJECTS}/account/${accountId}`, params, signal),

  /** Active projects of one partner. */
  listByPartner: (accountId: string, partnerId: number, params: ListParams, signal?: AbortSignal) =>
    getPage(`${API_URLS.PARTNERS}/account/${accountId}/${partnerId}/projects`, params, signal),

  /** Active partners of one project. */
  listByProject: (accountId: string, projectId: number, params: ListParams, signal?: AbortSignal) =>
    getPage(`${API_URLS.PROJECTS}/account/${accountId}/${projectId}/partners`, params, signal),

  assign: (accountId: string, partnerId: number, projectId: number, body: AssignmentRequest) =>
    apiService
      .post<ApiResponse<Assignment>>(API_URLS.PARTNER_PROJECTS, { ...body, accountId, partnerId, projectId }, FORM_CALL)
      .then((r) => r.data),

  update: (accountId: string, partnerId: number, projectId: number, body: AssignmentRequest) =>
    apiService
      .put<ApiResponse<Assignment>>(API_URLS.PARTNER_PROJECTS, { ...body, accountId, partnerId, projectId }, FORM_CALL)
      .then((r) => r.data),

  /** Marks the assignment REMOVED; the history is kept. */
  remove: (accountId: string, partnerId: number, projectId: number) =>
    apiService.delete<unknown>(
      `${API_URLS.PARTNER_PROJECTS}/account/${accountId}/partners/${partnerId}/projects/${projectId}`,
    ),
};
