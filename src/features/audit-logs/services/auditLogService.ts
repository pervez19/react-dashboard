import { apiService } from '../../../core/services/apiService';
import { API_URLS } from '../../../core/constants/apiUrls';
import type { ApiResponse, Page } from '../../../shared/types/sharedTypes';
import type { AuditLog } from '../types/auditLogTypes';

/** Audit logs are read only: there is no create, update or delete. The backend takes the account from the access token. */
export const auditLogService = {
  list: (params: Record<string, string | number>, signal?: AbortSignal) =>
    apiService
      .get<ApiResponse<Page<AuditLog>>>(API_URLS.AUDIT_LOGS, { params, signal })
      .then((r) => r.data),
};
