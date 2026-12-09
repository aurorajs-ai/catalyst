/**
 * The address a supplier is located by: the primary one, else the first. The caller passes the
 * active BILLING addresses already ordered by `rowId` ascending.
 */
export function businessPartnerPortalSelectBillingAddress<T extends { isPrimary?: boolean | null }>(
  addresses: readonly T[],
): T | undefined {
  return addresses.find(({ isPrimary }) => isPrimary) ?? addresses[0];
}
