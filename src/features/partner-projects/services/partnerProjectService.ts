import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse, Page } from '../../../shared/types/sharedTypes';
import type { Assignment, AssignmentRequest } from '../types/partnerProjectTypes';

type ListParams = Record<string, string | number>;

// Assign/update errors are shown inside the dialog, so no global error toast for them.
const FORM_CALL = { skipErrorNotification: true } as const;

const getPage = (url: string, params: ListParams, signal?: AbortSignal) =>
  apiService.get<ApiResponse<Page<Assignment>>>(url, { params, signal }).then((r) => r.data);

// The backend takes the account from the access token: it is never sent in the URL or the body.
export const partnerProjectService = {
  /** Every assignment of the account (filters: partnerId, projectId, relationshipType, status). */
  list: (params: ListParams, signal?: AbortSignal) =>
    getPage(API_URLS.PARTNER_PROJECTS, params, signal),

  /** Active projects of one partner. */
  listByPartner: (partnerId: number, params: ListParams, signal?: AbortSignal) =>
    getPage(`${API_URLS.PARTNERS}/${partnerId}/projects`, params, signal),

  /** Active partners of one project. */
  listByProject: (projectId: number, params: ListParams, signal?: AbortSignal) =>
    getPage(`${API_URLS.PROJECTS}/${projectId}/partners`, params, signal),

  assign: (partnerId: number, projectId: number, body: AssignmentRequest) =>
    apiService
      .post<ApiResponse<Assignment>>(API_URLS.PARTNER_PROJECTS, { ...body, partnerId, projectId }, FORM_CALL)
      .then((r) => r.data),

  update: (partnerId: number, projectId: number, body: AssignmentRequest) =>
    apiService
      .put<ApiResponse<Assignment>>(API_URLS.PARTNER_PROJECTS, { ...body, partnerId, projectId }, FORM_CALL)
      .then((r) => r.data),

  /** Marks the assignment REMOVED; the history is kept. */
  remove: (partnerId: number, projectId: number) =>
    apiService.delete<unknown>(
      `${API_URLS.PARTNER_PROJECTS}/partners/${partnerId}/projects/${projectId}`,
    ),
};
