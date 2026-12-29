// Rwandan National ID (NIDA) numbers are exactly 16 digits.
export const NATIONAL_ID_LENGTH = 16;
export const NATIONAL_ID_PATTERN = /^\d{16}$/;
export const NATIONAL_ID_ERROR = "National ID must be exactly 16 digits.";

/** Keeps digits only and cuts at 16, for use in onChange handlers. */
export const sanitizeNationalId = (raw: string): string =>
  String(raw || "").replace(/\D/g, "").slice(0, NATIONAL_ID_LENGTH);

export const isValidNationalId = (raw: unknown): boolean =>
  NATIONAL_ID_PATTERN.test(String(raw ?? "").trim());
