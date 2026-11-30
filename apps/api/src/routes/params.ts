const MAX_INT4 = 2147483647;

/** Parses a positive int4 id path param; null when it can never match a row. */
export function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return id >= 1 && id <= MAX_INT4 ? id : null;
}
