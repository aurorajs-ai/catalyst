import '@angular/compiler';
import { getRelationsNode } from '@aurora';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalSupplierDocument,
} from '@src/src/app/aurora.types';
import { getPurchaseInvoiceHeaderStandaloneColumns } from '../purchase-invoice-header.columns';
import { resolveSupplierDocumentView } from './purchase-invoice-header-supplier-document.view';

/**
 * Pure-function seam for the "Documento origen" (source document) section on the
 * purchase-invoice detail view. Extracted from the component so the display logic
 * (does a linked supplier-document exist? does its file expose a URL?) is
 * unit-testable without dragging in useAggregateShell / Apollo / TestBed.
 */

function makeSupplierDocument(
  overrides: Partial<BusinessPartnerPortalSupplierDocument> = {},
): BusinessPartnerPortalSupplierDocument {
  return {
    __typename: 'BusinessPartnerPortalSupplierDocument',
    id: 'sdoc-1',
    rowId: 1,
    businessPartnerId: 'bp-1',
    tenantId: 'tenant-1',
    isArchived: false,
    retryCount: 0,
    status: BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED,
    documentNumber: 'SDOC-2024-000001',
    file: null,
    ...overrides,
  };
}

function makeInvoice(
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceHeader> = {},
): BusinessPartnerPortalPurchaseInvoiceHeader {
  return {
    __typename: 'BusinessPartnerPortalPurchaseInvoiceHeader',
    id: 'inv-1',
    rowId: 1,
    businessPartnerId: 'bp-1',
    currencyCode: 'USD',
    discountAmount: 0,
    invoiceDate: '2024-01-01T00:00:00.000Z',
    invoiceNumber: 'PINV-2024-001',
    paidAmount: 0,
    status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum.DRAFT,
    subtotal: 0,
    taxAmount: 0,
    totalAmount: 0,
    supplierDocument: null,
    ...overrides,
  };
}

describe('resolveSupplierDocumentView', () => {
  it('returns documentNumber, status, and a non-null fileUrl when the linked document has a file.url', () => {
    const invoice = makeInvoice({
      supplierDocument: makeSupplierDocument({
        documentNumber: 'SDOC-2024-000042',
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
        file: { url: 'https://storage.example.com/documents/sdoc-42.pdf' },
      }),
    });

    expect(resolveSupplierDocumentView(invoice)).toEqual({
      documentNumber: 'SDOC-2024-000042',
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
      fileUrl: 'https://storage.example.com/documents/sdoc-42.pdf',
    });
  });

  it('returns fileUrl: null when the linked document has no file.url', () => {
    const invoice = makeInvoice({
      supplierDocument: makeSupplierDocument({
        documentNumber: 'SDOC-2024-000099',
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
        file: null,
      }),
    });

    expect(resolveSupplierDocumentView(invoice)).toEqual({
      documentNumber: 'SDOC-2024-000099',
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
      fileUrl: null,
    });
  });

  it('returns null when the invoice has no linked supplier document', () => {
    const invoice = makeInvoice({ supplierDocument: null });

    expect(resolveSupplierDocumentView(invoice)).toBeNull();
  });

  it('returns null when the invoice itself is null or undefined', () => {
    expect(resolveSupplierDocumentView(null)).toBeNull();
    expect(resolveSupplierDocumentView(undefined)).toBeNull();
  });
});

/**
 * Guards the eager-load contract the source-document card depends on: GraphQL
 * sub-field selection alone does NOT trigger the backend Drizzle `with`, so the
 * detail resolver must pass `constraint.relations` built from the columns. If a
 * future regen drops the supplierDocument relation column, the card would render
 * empty for linked invoices — this test fails first.
 */
describe('purchase-invoice-header eager-load relations', () => {
  it('includes supplierDocument in the relations node derived from the columns', () => {
    const relations = getRelationsNode(getPurchaseInvoiceHeaderStandaloneColumns());
    expect(relations?.['supplierDocument']).toBe(true);
  });
});
