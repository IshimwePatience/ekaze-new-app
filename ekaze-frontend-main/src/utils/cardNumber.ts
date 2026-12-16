const MOD = 100000000n;
const MULT = 47293817n;
const OFFSET = 13579246n;

/**
 * Formats a unique, deterministic 10-digit driver ID card number starting with "25".
 */
export function formatDriverCardNumber(
  workerId: number | string | undefined | null,
  existingCardNumber?: string | null
): string {
  if (typeof existingCardNumber === "string" && /^25\d{8}$/.test(existingCardNumber.trim())) {
    return existingCardNumber.trim();
  }
  const numId = parseInt(String(workerId || "0").replace(/\D/g, ""), 10);
  if (!numId || Number.isNaN(numId) || numId <= 0) {
    return "2500000001";
  }
  const code8 = (BigInt(numId) * MULT + OFFSET) % MOD;
  return `25${code8.toString().padStart(8, "0")}`;
}
