/**
 * Consumer-side read port: fiscal needs to resolve a country and, optionally, a first-level
 * administrative division (region) owned by the `common` bounded context, by their stable
 * public codes (ISO 3166-1 alpha-2 for the country, ISO 3166-2 for the region). The only
 * thing fiscal needs back is the id it stores on `FiscalTax.countryId` /
 * `administrativeAreaLevel1Id` — a minimal, fiscal-shaped DTO, not `common`'s full model
 * (Anti-Corruption Layer, per the cross-BC ports skill).
 *
 * `null` means "not found" — the port never throws for a missing lookup. Deciding whether a
 * missing country/region is fatal (it is, for `FiscalCatalogSeeder` — see
 * `@app/fiscal/shared/services/fiscal-catalog.seeder.ts`) is the CONSUMER's call, not this
 * port's.
 */
export interface FiscalCountryLookup {
  id: string;
}

export interface FiscalAdministrativeAreaLevel1Lookup {
  id: string;
}

export interface IFiscalGeographyReader {
  findCountryByIso3166Alpha2(iso3166Alpha2: string): Promise<FiscalCountryLookup | null>;
  findAdministrativeAreaLevel1ByCode(
    code: string,
  ): Promise<FiscalAdministrativeAreaLevel1Lookup | null>;
}
