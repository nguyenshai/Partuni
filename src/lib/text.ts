/**
 * Lower-cases text and removes Vietnamese accents so that searching
 * "sai gon" finds "Sài Gòn". Used by the mock search; the real backend
 * decides its own matching rules.
 */
export function normalizeText(value: string): string {
  const base = typeof value.normalize === "function" ? value.normalize("NFD") : value;
  return base
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}