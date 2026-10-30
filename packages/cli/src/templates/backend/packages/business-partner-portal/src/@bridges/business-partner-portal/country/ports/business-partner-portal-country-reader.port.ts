/**
 * Consumer-side read port: the supplier projection resolves the country of a SAP address, which the
 * `common` bounded context owns, by its ISO 3166-1 alpha-2 code. The only thing the portal needs
 * back is the id it stores on `partner-address.countryId`.
 *
 * `null` means "not found": the port never throws for a missing lookup, the consumer decides what
 * an unknown country means.
 */
export interface BusinessPartnerPortalCountryLookup {
  id: string;
}

export interface IBusinessPartnerPortalCountryReader {
  findCountryByIso3166Alpha2(
    iso3166Alpha2: string,
  ): Promise<BusinessPartnerPortalCountryLookup | null>;
}
