import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse, Page } from '../../../shared/types/sharedTypes';
import type { Partner, PartnerRequest } from '../types/partnerTypes';

type ListParams = Record<string, string | number>;

// Create/update errors are shown inside the form, so no global error toast for them.
const FORM_CALL = { skipErrorNotification: true } as const;

// Multi-tenant, like authentication-services: the signed-in user's accountId goes in the URL (reads, delete)
// or in the body (create, update). The backend answers 403 if it is not the account in the user's token.
export const partnerService = {
  list: (accountId: string, params: ListParams, signal?: AbortSignal) =>
    apiService
      .get<ApiResponse<Page<Partner>>>(`${API_URLS.PARTNERS}/account/${accountId}`, { params, signal })
      .then((r) => r.data),

  get: (accountId: string, id: number | string, signal?: AbortSignal) =>
    apiService.get<ApiResponse<Partner>>(`${API_URLS.PARTNERS}/account/${accountId}/${id}`, { signal }).then((r) => r.data),

  create: (accountId: string, body: PartnerRequest) =>
    apiService.post<ApiResponse<Partner>>(API_URLS.PARTNERS, { ...body, accountId }, FORM_CALL).then((r) => r.data),

  update: (accountId: string, id: number, body: PartnerRequest) =>
    apiService
      .put<ApiResponse<Partner>>(`${API_URLS.PARTNERS}/${id}`, { ...body, accountId }, FORM_CALL)
      .then((r) => r.data),

  /** Soft delete; the backend also removes the partner's active project assignments. */
  remove: (accountId: string, id: number) => apiService.delete<unknown>(`${API_URLS.PARTNERS}/account/${accountId}/${id}`),
};
