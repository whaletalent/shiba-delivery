/** Numeric id from a route param, or 0 when it isn't a positive integer. */
export function parseRouteId(raw: string): number {
  return /^\d+$/.test(raw) ? Number(raw) : 0;
}
