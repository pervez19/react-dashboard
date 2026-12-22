import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse, Page } from '../../../shared/types/sharedTypes';
import type { Partner, PartnerRequest } from '../types/partnerTypes';

type ListParams = Record<string, string | number>;

// Create/update errors are shown inside the form, so no global error toast for them.
const FORM_CALL = { skipErrorNotification: true } as const;

// The backend takes the account from the access token: it is never sent in the URL or the body.
export const partnerService = {
  list: (params: ListParams, signal?: AbortSignal) =>
    apiService
      .get<ApiResponse<Page<Partner>>>(API_URLS.PARTNERS, { params, signal })
      .then((r) => r.data),

  get: (id: number | string, signal?: AbortSignal) =>
    apiService.get<ApiResponse<Partner>>(`${API_URLS.PARTNERS}/${id}`, { signal }).then((r) => r.data),

  create: (body: PartnerRequest) =>
    apiService.post<ApiResponse<Partner>>(API_URLS.PARTNERS, body, FORM_CALL).then((r) => r.data),

  update: (id: number, body: PartnerRequest) =>
    apiService
      .put<ApiResponse<Partner>>(`${API_URLS.PARTNERS}/${id}`, body, FORM_CALL)
      .then((r) => r.data),

  /** Soft delete; the backend also removes the partner's active project assignments. */
  remove: (id: number) => apiService.delete<unknown>(`${API_URLS.PARTNERS}/${id}`),
};
