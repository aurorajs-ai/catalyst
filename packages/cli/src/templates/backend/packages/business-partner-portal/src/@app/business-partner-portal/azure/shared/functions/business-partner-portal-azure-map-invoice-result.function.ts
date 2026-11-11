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
import { businessPartnerPortalAzureTaxIdFromContent } from './business-partner-portal-azure-tax-id-from-content.function.js';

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
  legalEntityTin: string | null,
): BusinessPartnerPortalAzureMappedInvoiceResult {
  const fields: AzureFields = analyzeResult.documents?.[0]?.fields ?? {};

  return {
    header: mapHeader(fields, analyzeResult.content, legalEntityTin),
    lines: mapLines(fields.Items),
    taxes: mapTaxes(fields.TaxDetails),
    extraFields: mapExtraFields(fields, extraFieldNames),
    tables: (analyzeResult.tables ?? []).map(mapTable),
  };
}

/**
 * `supplierTaxId` is the `VendorTaxId` field; only when Azure read none, it is taken from the full
 * document text, and then its confidence is null (the mapping computed it, it was not read). The
 * customer id read and the tin of the document's legal entity are never taken from the text.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-025
 */
function mapHeader(
  fields: AzureFields,
  content: string | undefined,
  legalEntityTin: string | null,
): BusinessPartnerPortalInvoiceOcrHeader {
  const vendorTaxId = readString(fields.VendorTaxId);
  const customerTaxId = readString(fields.CustomerTaxId);
  const supplierTaxId =
    vendorTaxId ??
    businessPartnerPortalAzureTaxIdFromContent(content, [customerTaxId, legalEntityTin]);
  const supplierName = readString(fields.VendorName);
  const supplierAddress = readAddress(fields.VendorAddress);
  const invoiceNumber = readString(fields.InvoiceId);
  const invoiceDate = readDate(fields.InvoiceDate);
  const dueDate = readDate(fields.DueDate);
  const paymentTerms = readString(fields.PaymentTerm);
  const subtotal = readAmount(fields.SubTotal);
  const totalTax = readAmount(fields.TotalTax);
  const total = readAmount(fields.InvoiceTotal);

  // The currency confidence is the one of the field the value was read from.
  const currencyFromCode = readString(fields.CurrencyCode);
  const currencyFromTotal = fields.InvoiceTotal?.valueCurrency?.currencyCode ?? null;
  const currencyCode = currencyFromCode ?? currencyFromTotal;
  const currencyField = currencyFromCode === null ? fields.InvoiceTotal : fields.CurrencyCode;

  return {
    supplierTaxId,
    supplierName,
    supplierAddress,
    customerTaxId,
    invoiceNumber,
    invoiceDate,
    dueDate,
    paymentTerms,
    currencyCode,
    subtotal,
    totalTax,
    total,
    confidence: {
      supplierTaxId: readConfidence(vendorTaxId, fields.VendorTaxId),
      supplierName: readConfidence(supplierName, fields.VendorName),
      supplierAddress: readConfidence(supplierAddress, fields.VendorAddress),
      customerTaxId: readConfidence(customerTaxId, fields.CustomerTaxId),
      invoiceNumber: readConfidence(invoiceNumber, fields.InvoiceId),
      invoiceDate: readConfidence(invoiceDate, fields.InvoiceDate),
      dueDate: readConfidence(dueDate, fields.DueDate),
      paymentTerms: readConfidence(paymentTerms, fields.PaymentTerm),
      currencyCode: readConfidence(currencyCode, currencyField),
      subtotal: readConfidence(subtotal, fields.SubTotal),
      totalTax: readConfidence(totalTax, fields.TotalTax),
      total: readConfidence(total, fields.InvoiceTotal),
    },
  };
}

function mapLines(
  items: BusinessPartnerPortalAzureField | undefined,
): BusinessPartnerPortalInvoiceOcrLine[] {
  return (items?.valueArray ?? []).map((item) => {
    const line: AzureFields = item.valueObject ?? {};
    const description = readString(line.Description);
    const quantity = line.Quantity?.valueNumber ?? null;
    const unitPrice = readAmount(line.UnitPrice);
    const amount = readAmount(line.Amount);
    const taxRate = parseRate(readString(line.TaxRate));

    return {
      description,
      quantity,
      unitPrice,
      amount,
      taxRate,
      confidence: {
        description: readConfidence(description, line.Description),
        quantity: readConfidence(quantity, line.Quantity),
        unitPrice: readConfidence(unitPrice, line.UnitPrice),
        amount: readConfidence(amount, line.Amount),
        taxRate: readConfidence(taxRate, line.TaxRate),
      },
    };
  });
}

// Azure never sends a taxable base in `TaxDetails` (measured), so it stays null.
function mapTaxes(
  taxDetails: BusinessPartnerPortalAzureField | undefined,
): BusinessPartnerPortalInvoiceOcrTax[] {
  return (taxDetails?.valueArray ?? []).map((entry) => {
    const tax: AzureFields = entry.valueObject ?? {};
    const rate = parseRate(readString(tax.Rate));
    const taxAmount = readAmount(tax.Amount);

    return {
      rate,
      taxableAmount: null,
      taxAmount,
      confidence: {
        rate: readConfidence(rate, tax.Rate),
        taxableAmount: null,
        taxAmount: readConfidence(taxAmount, tax.Amount),
      },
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

// Copied exactly as the SDK gives it. A value that came out null has no confidence: it would
// describe a value that does not exist.
function readConfidence(
  value: unknown,
  field: BusinessPartnerPortalAzureField | undefined,
): number | null {
  return value === null ? null : (field?.confidence ?? null);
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
