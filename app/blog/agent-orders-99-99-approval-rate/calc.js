// Pure arithmetic for the chargeback-rate comparison. No browser APIs, so it can be tested in Node.
// Wilson score interval: Wilson (1927), equation as printed in Lyles et al., PMC7531056, eq. (1).
// Ratio interval and 0.5 convention: MedCalc manual, "Relative risk and odds ratio".
export const Z = 1.96;
export const MAX = 10000000;

// Whole numbers only. Commas and spaces are stripped. Returns {value} or {error}.
export function parseCount(raw, { min, max, label }) {
  const s = String(raw ?? "").replace(/[,\s]/g, "");
  if (s === "") return { empty: true };
  if (!/^\d+$/.test(s)) return { error: `${label}: enter a whole number, with no decimals or minus sign.` };
  const v = Number(s);
  if (v < min) return { error: `${label}: enter a number of ${min} or more.` };
  if (v > max) return { error: `${label}: the most this tool accepts is ${max.toLocaleString("en-GB")}.` };
  return { value: v };
}

export function wilson(x, n, z = Z) {
  const p = x / n, z2 = z * z;
  const centre = p + z2 / (2 * n);
  const half = z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n);
  const d = 1 + z2 / n;
  return { p, lo: Math.max(0, (centre - half) / d), hi: Math.min(1, (centre + half) / d) };
}

// a = agent chargebacks, n1 = agent orders, b = human chargebacks, n2 = human orders.
export function compare(n1, a, n2, b) {
  const agent = wilson(a, n1), human = wilson(b, n2);
  const corrected = a === 0 || b === 0;
  const out = { agent, human, corrected, ratio: null, ratioLo: null, ratioHi: null, ratioNote: null, verdict: "cannot" };
  if (a === 0 && b === 0) { out.ratioNote = "not defined (neither group has a chargeback)"; return out; }
  // MedCalc: when zeros cause problems add 0.5 to all four cells (a, n1-a, b, n2-b), so each order count gains 1.
  const A = corrected ? a + 0.5 : a, N1 = corrected ? n1 + 1 : n1;
  const B = corrected ? b + 0.5 : b, N2 = corrected ? n2 + 1 : n2;
  const rr = (A / N1) / (B / N2);
  const se = Math.sqrt(1 / A - 1 / N1 + 1 / B - 1 / N2);
  out.ratio = rr;
  if (!(se > 0) || !isFinite(se)) { out.ratioNote = "interval cannot be computed (zero spread)"; return out; }
  out.ratioLo = Math.exp(Math.log(rr) - Z * se);
  out.ratioHi = Math.exp(Math.log(rr) + Z * se);
  if (out.ratioLo > 1) out.verdict = "higher";
  else if (out.ratioHi < 1) out.verdict = "lower";
  return out;
}

// Orders needed so the full Wilson width reaches w (fraction), normal approximation. null when p is 0 or 1.
export function ordersForWidth(p, w) {
  if (!(p > 0 && p < 1)) return null;
  return Math.ceil((4 * Z * Z * p * (1 - p)) / (w * w));
}
