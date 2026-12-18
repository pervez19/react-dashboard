export const AUDIT_ENTITY_TYPES = ['PARTNER', 'PROJECT', 'PARTNER_PROJECT'] as const;
export const AUDIT_ACTIONS = ['CREATE', 'UPDATE', 'DELETE', 'ASSIGN', 'UNASSIGN'] as const;

/** One audit record. `oldValues` / `newValues` are JSON text (or null). */
export interface AuditLog {
  id: number;
  entityType: (typeof AUDIT_ENTITY_TYPES)[number];
  entityId: number;
  action: (typeof AUDIT_ACTIONS)[number];
  oldValues: string | null;
  newValues: string | null;
  performedBy: string;
  performedAt: number;
}
