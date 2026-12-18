import type { ApiError } from '../interceptors/errorInterceptor';

/** The message a form shows above its fields when saving failed. Field errors are shown on the fields. */
export function saveErrorMessage(error: ApiError): string {
  if (error.status === 409) {
    return 'Someone else changed this record while you were editing. Reload to get the latest version, then make your changes again.';
  }
  if (Object.keys(error.fieldErrors).length > 0) return 'Please fix the highlighted fields.';
  return error.message;
}

/** Trimmed text, or null for an empty field (the API stores "no value" as null). */
export const textOrNull = (value: string): string | null => value.trim() || null;
