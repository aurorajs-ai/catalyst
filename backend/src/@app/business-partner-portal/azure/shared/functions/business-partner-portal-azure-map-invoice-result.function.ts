import type {
  BusinessPartnerPortalInvoiceOcrAddress,
  BusinessPartnerPortalInvoiceOcrExtraField,
  BusinessPartnerPortalInvoiceOcrHeader,
  BusinessPartnerPortalInvoiceOcrLine,
  BusinessPartnerPortalInvoiceOcrTable,
  BusinessPartnerPortalInvoiceOcrTableRow,
  BusinessPartnerPortalInvoiceOcrTax,
} from '@app/business-partner-portal/shared/index.js';

import type {
  BusinessPartnerPortalAzureAnalyzeResult,
  BusinessPartnerPortalAzureField,
  BusinessPartnerPortalAzureTable,
} from '../types/index.js';

type AzureFields = Record<string, BusinessPartnerPortalAzureField>;

export interface BusinessPartnerPortalAzureMappedInvoiceResult {
  header: BusinessPartnerPortalInvoiceOcrHeader;
  lines: BusinessPartnerPortalInvoiceOcrLine[];
  taxes: BusinessPartnerPortalInvoiceOcrTax[];
  extraFields: BusinessPartnerPortalInvoiceOcrExtraField[];
  tables: BusinessPartnerPortalInvoiceOcrTable[];
}

export function businessPartnerPortalAzureMapInvoiceResult(
  analyzeResult: BusinessPartnerPortalAzureAnalyzeResult,
  extraFieldNames: readonly string[],
): BusinessPartnerPortalAzureMappedInvoiceResult {
  const fields: AzureFields = analyzeResult.documents?.[0]?.fields ?? {};

  return {
    header: mapHeader(fields),
    lines: mapLines(fields.Items),
    taxes: mapTaxes(fields.TaxDetails),
    extraFields: mapExtraFields(fields, extraFieldNames),
    tables: (analyzeResult.tables ?? []).map(mapTable),
  };
}

function mapHeader(fields: AzureFields): BusinessPartnerPortalInvoiceOcrHeader {
  return {
    supplierTaxId: readString(fields.VendorTaxId),
    supplierName: readString(fields.VendorName),
    supplierAddress: readAddress(fields.VendorAddress),
    customerTaxId: readString(fields.CustomerTaxId),
    invoiceNumber: readString(fields.InvoiceId),
    invoiceDate: readDate(fields.InvoiceDate),
    dueDate: readDate(fields.DueDate),
    paymentTerms: readString(fields.PaymentTerm),
    currencyCode:
      readString(fields.CurrencyCode) ?? fields.InvoiceTotal?.valueCurrency?.currencyCode ?? null,
    subtotal: readAmount(fields.SubTotal),
    totalTax: readAmount(fields.TotalTax),
    total: readAmount(fields.InvoiceTotal),
  };
}

function mapLines(
  items: BusinessPartnerPortalAzureField | undefined,
): BusinessPartnerPortalInvoiceOcrLine[] {
  return (items?.valueArray ?? []).map((item) => {
    const line: AzureFields = item.valueObject ?? {};
    return {
      description: readString(line.Description),
      quantity: line.Quantity?.valueNumber ?? null,
      unitPrice: readAmount(line.UnitPrice),
      amount: readAmount(line.Amount),
      taxRate: parseRate(readString(line.TaxRate)),
    };
  });
}

// Azure never sends a taxable base in `TaxDetails` (measured), so it stays null.
function mapTaxes(
  taxDetails: BusinessPartnerPortalAzureField | undefined,
): BusinessPartnerPortalInvoiceOcrTax[] {
  return (taxDetails?.valueArray ?? []).map((entry) => {
    const tax: AzureFields = entry.valueObject ?? {};
    return {
      rate: parseRate(readString(tax.Rate)),
      taxableAmount: null,
      taxAmount: readAmount(tax.Amount),
    };
  });
}

function mapExtraFields(
  fields: AzureFields,
  extraFieldNames: readonly string[],
): BusinessPartnerPortalInvoiceOcrExtraField[] {
  const extraFields: BusinessPartnerPortalInvoiceOcrExtraField[] = [];

  for (const name of extraFieldNames) {
    const field = fields[name];
    if (field && typeof field.content === 'string' && field.content.trim().length > 0) {
      extraFields.push({ name, value: field.content, confidence: field.confidence ?? 0 });
    }
  }

  return extraFields;
}

function mapTable(table: BusinessPartnerPortalAzureTable): BusinessPartnerPortalInvoiceOcrTable {
  const pageNumbers = [
    ...new Set((table.boundingRegions ?? []).map((region) => region.pageNumber)),
  ].sort((a, b) => a - b);

  const headerRowIndexes = new Set<number>();
  const cellsByRow = new Map<number, string[]>();

  for (const cell of table.cells) {
    let rowCells = cellsByRow.get(cell.rowIndex);
    if (!rowCells) {
      rowCells = Array.from({ length: table.columnCount }, () => '');
      cellsByRow.set(cell.rowIndex, rowCells);
    }
    rowCells[cell.columnIndex] = cell.content;
    if (cell.kind === 'columnHeader') {
      headerRowIndexes.add(cell.rowIndex);
    }
  }

  const rows: BusinessPartnerPortalInvoiceOcrTableRow[] = [...cellsByRow.keys()]
    .sort((a, b) => a - b)
    .map((rowIndex) => ({
      isHeader: headerRowIndexes.has(rowIndex),
      cells: cellsByRow.get(rowIndex) ?? [],
    }));

  return { pageNumbers, columnCount: table.columnCount, rows };
}

function readAddress(
  field: BusinessPartnerPortalAzureField | undefined,
): BusinessPartnerPortalInvoiceOcrAddress | null {
  const address = field?.valueAddress;
  if (!address) return null;

  const streetFromParts = [address.houseNumber, address.road].filter(Boolean).join(' ');

  return {
    addressLine1: address.streetAddress ?? (streetFromParts === '' ? null : streetFromParts),
    addressLine2: address.unit ?? null,
    city: address.city ?? null,
    postalCode: address.postalCode ?? null,
    province: address.state ?? null,
    country: address.countryRegion ?? null,
  };
}

function readString(field: BusinessPartnerPortalAzureField | undefined): string | null {
  return field?.valueString ?? null;
}

function readDate(field: BusinessPartnerPortalAzureField | undefined): string | null {
  return field?.valueDate ?? null;
}

function readAmount(field: BusinessPartnerPortalAzureField | undefined): number | null {
  return field?.valueCurrency?.amount ?? null;
}

// Azure delivers rates as text with noise around the number ("21%", "21%:", "0%[1]"), so the
// rate is the LEADING number; text with no leading number is not a rate.
function parseRate(rateText: string | null): number | null {
  const match = rateText?.match(/^\s*(\d+(?:[.,]\d+)?)/);
  return match ? Number(match[1]!.replace(',', '.')) : null;
}
