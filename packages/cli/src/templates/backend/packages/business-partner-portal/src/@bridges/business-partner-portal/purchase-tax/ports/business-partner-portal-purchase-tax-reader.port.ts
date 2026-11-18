/**
 * Consumer-side read port: the purchase invoice tax matching needs the active purchase taxes of the
 * fiscal catalog, read by the country of the supplier (matching) or by id (send). The DTO is the minimal
 * shape that validation reads, not the full `fiscal/tax` model (Anti-Corruption Layer): the
 * supplier may rename or reshape its model and only the adapter breaks.
 */
export interface BusinessPartnerPortalPurchaseTax {
  id: string;
  code: string;
  /** Rate as a number, e.g. 21 for 21 %. */
  percentage: number;
  /** Functional category of the catalog entry, e.g. STANDARD_VAT, WITHHOLDING, PASS_THROUGH. */
  category: string;
  /** Territory inside the country (region): null for a tax of the whole country. */
  administrativeAreaLevel1Id: string | null;
  /** Fiscal positions this tax is eligible for. */
  fiscalPositionIds: string[];
}

export interface IBusinessPartnerPortalPurchaseTaxReader {
  /** Active purchase-side taxes of the country, regional ones included. */
  findActivePurchaseTaxesByCountry(countryId: string): Promise<BusinessPartnerPortalPurchaseTax[]>;
  /** The active purchase-side taxes among `ids`, whatever their country; unknown or retired ids are left out. */
  findActivePurchaseTaxesByIds(ids: string[]): Promise<BusinessPartnerPortalPurchaseTax[]>;
}
