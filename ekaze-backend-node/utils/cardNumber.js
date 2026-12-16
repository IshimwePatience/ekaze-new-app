const MOD = 100000000n;
const MULT = 47293817n;
const INV_MULT = 47038153n;
const OFFSET = 13579246n;

/**
 * Generates a deterministic, 1-to-1 unique 10-digit card ID starting with "25"
 * for a given driver/worker ID (or returns a valid existing 25XXXXXXXX card ID).
 */
function formatDriverCardNumber(workerId, existingCardNumber) {
  if (typeof existingCardNumber === 'string' && /^25\d{8}$/.test(existingCardNumber.trim())) {
    return existingCardNumber.trim();
  }
  const numId = parseInt(String(workerId || '0').replace(/\D/g, ''), 10);
  if (!numId || isNaN(numId) || numId <= 0) {
    return '2500000001';
  }
  const code8 = (BigInt(numId) * MULT + OFFSET) % MOD;
  return `25${code8.toString().padStart(8, '0')}`;
}

/**
 * Inverts a 10-digit card ID starting with "25" back into the underlying worker ID.
 */
function decodeCardNumberToWorkerId(cardNumber) {
  const clean = String(cardNumber || '').replace(/[\s-]+/g, '').trim();
  if (!/^25\d{8}$/.test(clean)) return null;
  const code8 = BigInt(clean.slice(2));
  const raw = ((code8 - OFFSET + MOD) * INV_MULT) % MOD;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num >= 1 ? num : null;
}

module.exports = {
  formatDriverCardNumber,
  decodeCardNumberToWorkerId
};
