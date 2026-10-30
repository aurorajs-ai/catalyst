import { UnprocessableEntityException } from '@nestjs/common';

/** `to_AddressUsage.AddressUsage` that marks the address SAP uses by default for the partner. */
const SAP_DEFAULT_ADDRESS_USAGE = 'XXDEFAULT';

/** The one address of the supplier the portal projects. Blank SAP strings are already `null`. */
export interface SapSupplierAddress {
  addressId: string;
  street: string | null;
  houseNumber: string | null;
  city: string | null;
  postalCode: string | null;
  /** ISO 3166-1 alpha-2 code, as SAP sends it. */
  country: string | null;
}

/** What the portal reads of an `A_BusinessPartner` record that is a supplier. */
export interface SapSupplier {
  businessPartner: string;
  name: string;
  isActive: boolean;
  tin: string | null;
  companyCodes: string[];
  defaultAddress: SapSupplierAddress | null;
}

type SapObject = Record<string, unknown>;

const isObject = (value: unknown): value is SapObject =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null;

/**
 * Failure of a navigation that the payload does not carry. OData v2 answers `{__deferred: ...}`
 * instead of `{results: [...]}` for a navigation that was not expanded: the operator has to fix
 * the source, so the message says where.
 */
function missingExpand(businessPartner: string, expand: string): UnprocessableEntityException {
  return new UnprocessableEntityException(
    `SAP BusinessPartner ${businessPartner}: the "${expand}" navigation is not expanded. ` +
      `Add "${expand}" to the "expand" field of the sap-pull-source of the BusinessPartner object ` +
      '(and to the fetch spec of the event projector).',
  );
}

function resultsOf(value: unknown, businessPartner: string, expand: string): SapObject[] {
  if (!isObject(value) || !Array.isArray(value['results'])) {
    throw missingExpand(businessPartner, expand);
  }

  return value['results'].filter(isObject);
}

/**
 * Tax number of the supplier. Priority: ES1, ES0, the first type that ends in 0, the first of any
 * type; entries without a number never count.
 */
function pickTin(taxes: SapObject[]): string | null {
  const candidates = taxes.flatMap((tax) => {
    const type = text(tax['BPTaxType']);
    const number = text(tax['BPTaxNumber']);
    return type !== null && number !== null ? [{ type, number }] : [];
  });

  return (
    (
      candidates.find(({ type }) => type === 'ES1') ??
      candidates.find(({ type }) => type === 'ES0') ??
      candidates.find(({ type }) => type.endsWith('0')) ??
      candidates[0]
    )?.number ?? null
  );
}

function parseDefaultAddress(
  addresses: SapObject[],
  businessPartner: string,
): SapSupplierAddress | null {
  for (const address of addresses) {
    const usages = resultsOf(
      address['to_AddressUsage'],
      businessPartner,
      'to_BusinessPartnerAddress/to_AddressUsage',
    );

    if (!usages.some((usage) => usage['AddressUsage'] === SAP_DEFAULT_ADDRESS_USAGE)) continue;

    const addressId = text(address['AddressID']);
    if (addressId === null) return null;

    return {
      addressId,
      street: text(address['StreetName']),
      houseNumber: text(address['HouseNumber']),
      city: text(address['CityName']),
      postalCode: text(address['PostalCode']),
      country: text(address['Country']),
    };
  }

  return null;
}

/**
 * Anti-corruption layer of the supplier projection: validates a raw `A_BusinessPartner` OData v2
 * record at runtime and returns the shape the portal reads. Returns `null` for a business partner
 * that is not a supplier (`Supplier` empty), which the caller ignores.
 *
 * @throws UnprocessableEntityException when the payload cannot be projected: no key, no name, or a
 * navigation that was not expanded.
 */
export function parseSapSupplier(raw: unknown): SapSupplier | null {
  if (!isObject(raw)) {
    throw new UnprocessableEntityException('SAP BusinessPartner ACL: raw payload is not an object');
  }

  const businessPartner = text(raw['BusinessPartner']);
  if (businessPartner === null) {
    throw new UnprocessableEntityException(
      'SAP BusinessPartner ACL: required field BusinessPartner is missing or empty',
    );
  }

  if (text(raw['Supplier']) === null) return null;

  const name = text(raw['BusinessPartnerFullName']);
  if (name === null) {
    throw new UnprocessableEntityException(
      `SAP BusinessPartner ${businessPartner}: the supplier has no BusinessPartnerFullName, so its tenant has no name`,
    );
  }

  const taxes = resultsOf(raw['to_BusinessPartnerTax'], businessPartner, 'to_BusinessPartnerTax');
  const addresses = resultsOf(
    raw['to_BusinessPartnerAddress'],
    businessPartner,
    'to_BusinessPartnerAddress',
  );

  const supplier = raw['to_Supplier'];
  if (!isObject(supplier)) throw missingExpand(businessPartner, 'to_Supplier');
  const companies = resultsOf(
    supplier['to_SupplierCompany'],
    businessPartner,
    'to_Supplier/to_SupplierCompany',
  );

  return {
    businessPartner,
    name,
    isActive: raw['BusinessPartnerIsBlocked'] !== true && raw['IsMarkedForArchiving'] !== true,
    tin: pickTin(taxes),
    companyCodes: [...new Set(companies.flatMap((company) => text(company['CompanyCode']) ?? []))],
    defaultAddress: parseDefaultAddress(addresses, businessPartner),
  };
}
