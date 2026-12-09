import '@angular/compiler';
import { getRelationsNode } from '@aurora';
import {
  BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalSupplierDocument,
} from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';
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
    receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.MANUAL,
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
    isDoubtResolved: false,
    hasManualTaxAmounts: false,
    isDuplicateForced: false,
    invoiceDate: '2024-01-01T00:00:00.000Z',
    invoiceNumber: 'PINV-2024-001',
    issues: [],
    stepTwoDiscrepancies: null,
    paidAmount: 0,
    paymentMethodLabel: 'Bank transfer',
    stateId: 'state-1',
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
      id: 'sdoc-1',
      documentNumber: 'SDOC-2024-000042',
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
      fileUrl: 'https://storage.example.com/documents/sdoc-42.pdf',
      kind: 'other',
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
      id: 'sdoc-1',
      documentNumber: 'SDOC-2024-000099',
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
      fileUrl: null,
      kind: 'other',
    });
  });

  it.each([
    ['application/pdf', 'invoice.pdf', 'pdf'],
    ['image/jpeg', 'scan.jpg', 'image'],
    ['image/png', 'scan.png', 'image'],
    ['application/octet-stream', 'SCAN.JPEG', 'image'],
    ['application/octet-stream', 'Invoice.PDF', 'pdf'],
    ['application/zip', 'bundle.zip', 'other'],
  ])(
    'tells a %s file named %s apart as %s, from its mime type or else its extension',
    (mimetype, name, kind) => {
      const invoice = makeInvoice({
        supplierDocument: makeSupplierDocument({
          file: { url: 'https://files.test/x', mimetype, originFilename: name },
        }),
      });

      expect(resolveSupplierDocumentView(invoice)?.kind).toBe(kind);
    },
  );

  it('prepends the API origin to a root-relative (private) file url', () => {
    // supplier-document files are ALWAYS private (BR-BPP-SUPPLIER-DOCUMENT-022),
    // so the backend persists a ROOT-RELATIVE url and signs it per read. The SPA
    // and the API are different origins (no dev proxy), so handing the raw url to
    // `[href]` resolves it against the SPA origin → 404.
    const invoice = makeInvoice({
      supplierDocument: makeSupplierDocument({
        file: { url: '/api/storage-account/file-manager/private/bp-1/sdoc-42.pdf?exp=1&sig=abc' },
      }),
    });

    expect(resolveSupplierDocumentView(invoice)?.fileUrl).toBe(
      `${new URL(environment.api.rest).origin}/api/storage-account/file-manager/private/bp-1/sdoc-42.pdf?exp=1&sig=abc`,
    );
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
 * Guards ONE HALF of the eager-load contract the source-document card depends on:
 * that the COLUMNS still yield a `supplierDocument` relation. GraphQL sub-field
 * selection alone does NOT trigger the backend Drizzle `with`, so the detail
 * resolver must pass `constraint.relations` built from these columns.
 *
 * This test cannot catch the resolver dropping that constraint — which is exactly
 * what regen 50e71d81 did, while this assertion stayed green and the card rendered
 * empty for weeks. The other half (the resolver actually SENDING the relations)
 * is pinned in `../data-access/purchase-invoice-header.resolvers.spec.ts`. Both
 * halves are needed; neither alone protects the card.
 */
describe('purchase-invoice-header eager-load relations', () => {
  it('includes supplierDocument in the relations node derived from the columns', () => {
    const relations = getRelationsNode(getPurchaseInvoiceHeaderStandaloneColumns());
    expect(relations?.['supplierDocument']).toBe(true);
  });
});
