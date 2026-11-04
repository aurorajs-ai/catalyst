// Structural subset of the Azure `analyzeResult` that the adapter reads. The SDK output
// types satisfy it, so mapping is field by field with no cast (HR-ACL-001) and the specs
// can feed reduced literals instead of full SDK payloads.
export interface BusinessPartnerPortalAzureCurrencyValue {
  amount: number;
  currencyCode?: string;
}

export interface BusinessPartnerPortalAzureAddressValue {
  streetAddress?: string;
  houseNumber?: string;
  road?: string;
  unit?: string;
  postalCode?: string;
  city?: string;
  state?: string;
  countryRegion?: string;
}

export interface BusinessPartnerPortalAzureField {
  content?: string;
  confidence?: number;
  valueString?: string;
  valueDate?: string;
  valueNumber?: number;
  valueCurrency?: BusinessPartnerPortalAzureCurrencyValue;
  valueAddress?: BusinessPartnerPortalAzureAddressValue;
  valueArray?: BusinessPartnerPortalAzureField[];
  valueObject?: Record<string, BusinessPartnerPortalAzureField>;
}

export interface BusinessPartnerPortalAzureDocument {
  fields?: Record<string, BusinessPartnerPortalAzureField>;
}

export interface BusinessPartnerPortalAzureTableCell {
  kind?: string;
  rowIndex: number;
  columnIndex: number;
  content: string;
}

export interface BusinessPartnerPortalAzureBoundingRegion {
  pageNumber: number;
}

export interface BusinessPartnerPortalAzureTable {
  columnCount: number;
  cells: BusinessPartnerPortalAzureTableCell[];
  boundingRegions?: BusinessPartnerPortalAzureBoundingRegion[];
}

export interface BusinessPartnerPortalAzureAnalyzeResult {
  /** Full text of the document, as Azure read it. */
  content?: string;
  documents?: BusinessPartnerPortalAzureDocument[];
  tables?: BusinessPartnerPortalAzureTable[];
}
