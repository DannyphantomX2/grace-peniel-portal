// Tidies a phone number the way people type it, and refuses anything that cannot be a number.
// "0806 693 8264" -> "08066938264", "+234 806 693 8264" -> "+2348066938264", "" -> nothing (allowed).
export function normalizePhone(input) {
  const raw = String(input ?? '').trim();
  if (!raw) return { ok: true, value: null };
  const cleaned = raw.replace(/[\s().-]/g, '');
  if (!/^\+?\d{7,15}$/.test(cleaned)) return { ok: false, value: null };
  return { ok: true, value: cleaned };
}
