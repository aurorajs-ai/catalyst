/**
 * Comparison keys of a tax id: the tax id upper-cased with spaces, hyphens and dots removed, plus
 * the same value without its first two characters when both are letters (a country prefix such as
 * `ES` or `FR`). Two tax ids are the same when they share a key; the matching is done in memory, so
 * no normalized column exists in the database.
 */
export function businessPartnerPortalTinKeys(tin: string | null | undefined): string[] {
  const normalized = (tin ?? '').toUpperCase().replace(/[\s.-]/g, '');

  if (normalized === '') return [];

  const withoutCountryPrefix = /^[A-Z]{2}/.test(normalized) ? normalized.slice(2) : '';

  return withoutCountryPrefix === '' ? [normalized] : [normalized, withoutCountryPrefix];
}

export function businessPartnerPortalTinsMatch(
  first: string | null | undefined,
  second: string | null | undefined,
): boolean {
  const secondKeys = businessPartnerPortalTinKeys(second);

  return businessPartnerPortalTinKeys(first).some((key) => secondKeys.includes(key));
}
