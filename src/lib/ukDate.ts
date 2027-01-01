// Helpers for displaying/parsing dates in UK format (dd/mm/yyyy) while keeping
// the stored/serialised value as an ISO `yyyy-mm-dd` string.

/** ISO `yyyy-mm-dd` → UK `dd/mm/yyyy` (empty string if not a full ISO date). */
export function isoToUk(iso: string): string {
  const m = (iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** UK `dd/mm/yyyy` → ISO `yyyy-mm-dd`, or null if not a valid calendar date. */
export function ukToIso(uk: string): string | null {
  const m = (uk || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const day = +m[1];
  const month = +m[2];
  const year = +m[3];
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  // Reject impossible dates like 31/02/2026.
  if (dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
