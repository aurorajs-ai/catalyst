import { resolveStorageFileUrl } from '@aurora';
import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';

/**
 * Storage file descriptor shape as it actually arrives on the `file` JSON scalar
 * at runtime (see `frontend/src/app/aurora.types.ts` doc comment on
 * `BusinessPartnerPortalSupplierDocument.file`). The GraphQL schema types this
 * field as an opaque `JSON` scalar, so we narrow it locally instead of trusting
 * `any`.
 */
interface SupplierDocumentFileDescriptor {
  url?: string;
  mimetype?: string;
  originFilename?: string;
}

/** How the document panel shows the file: the PDF viewer, an `<img>`, or only a link. */
export type SupplierDocumentKind = 'pdf' | 'image' | 'other';

export interface SupplierDocumentView {
  id: string;
  documentNumber: string;
  status: string;
  fileUrl: string | null;
  kind: SupplierDocumentKind;
}

const IMAGE_EXTENSION = /\.(jpe?g|png)$/i;

/** The mime type decides; the extension is the fallback for a generic `octet-stream` upload. */
function kindOf(file: SupplierDocumentFileDescriptor | null): SupplierDocumentKind {
  const mimetype = file?.mimetype?.toLowerCase() ?? '';
  const name = file?.originFilename ?? '';

  if (mimetype === 'application/pdf' || /\.pdf$/i.test(name)) return 'pdf';
  if (mimetype === 'image/jpeg' || mimetype === 'image/png' || IMAGE_EXTENSION.test(name)) {
    return 'image';
  }

  return 'other';
}

/**
 * Pure presentation seam for the "Documento origen" (source document) section on
 * the purchase-invoice detail view. Reads the already-loaded invoice — no
 * fetching — and projects the linked supplier-document into the exact shape the
 * template needs. Returns `null` when no supplier-document is linked.
 */
export function resolveSupplierDocumentView(
  invoice: BusinessPartnerPortalPurchaseInvoiceHeader | null | undefined,
): SupplierDocumentView | null {
  const supplierDocument = invoice?.supplierDocument;
  if (!supplierDocument) {
    return null;
  }

  const file = supplierDocument.file as SupplierDocumentFileDescriptor | null;

  return {
    id: supplierDocument.id,
    documentNumber: supplierDocument.documentNumber ?? '',
    status: supplierDocument.status,
    // supplier-document files are always private (BR-BPP-SUPPLIER-DOCUMENT-022),
    // so `url` arrives root-relative and needs the API origin to be followable.
    fileUrl: resolveStorageFileUrl(file?.url),
    kind: kindOf(file),
  };
}
