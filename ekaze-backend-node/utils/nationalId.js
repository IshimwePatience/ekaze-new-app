// Rwandan National ID (NIDA) numbers are exactly 16 digits.
const NATIONAL_ID_ERROR = 'National ID must be exactly 16 digits.';

const isValidNationalId = (raw) => /^\d{16}$/.test(String(raw || '').trim());

/** Returns an error message when a non-empty value is not 16 digits, otherwise null. */
const nationalIdError = (raw) => {
  const v = String(raw ?? '').trim();
  if (!v) return null;
  return isValidNationalId(v) ? null : NATIONAL_ID_ERROR;
};

module.exports = { NATIONAL_ID_ERROR, isValidNationalId, nationalIdError };
