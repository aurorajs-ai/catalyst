/**
 * Comparison keys of a tax id: the tax id upper-cased with every character outside `A-Z` and `0-9`
 * removed, plus the same value without its first two characters when both are letters (a country
 * prefix such as `ES` or `FR`). Two tax ids are the same when they share a key. The class is ASCII
 * on purpose: the backfill of `business-partner.tinKeys` writes the same definition in SQL
 * (`regexp_replace(upper(tin), '[^A-Z0-9]', '', 'g')`) and a locale-dependent class could make both
 * sides disagree. A printed label such as `RNC` is not stripped: it is kept as letters.
 */
export function businessPartnerPortalTinKeys(tin: string | null | undefined): string[] {
  const normalized = (tin ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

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

/** Value of `business-partner.tinKeys`: NULL, never an empty array, when the tin yields no key. */
export function businessPartnerPortalTinKeysColumn(
  tin: string | null | undefined,
): string[] | null {
  const keys = businessPartnerPortalTinKeys(tin);

  return keys.length > 0 ? keys : null;
}
