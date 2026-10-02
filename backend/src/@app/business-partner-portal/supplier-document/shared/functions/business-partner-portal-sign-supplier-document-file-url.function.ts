import { BusinessPartnerPortalSupplierDocument } from '@api/graphql.js';
import {
  STORAGE_ACCOUNT_VISIBILITY,
  StorageAccountFileManagerFile,
} from '@bridges/storage-account/file-manager/index.js';
import { IStorageAccountSignedUrl } from '@bridges/storage-account/signed-url/index.js';

// BR-BPP-SUPPLIER-DOCUMENT (new): supplier-document files are ALWAYS private
// — the persisted `file.url` is the canonical UNSIGNED reference (D2 of
// `storage-account-signed-url`). Short TTL: a detail read signs once, right
// before the response leaves the server; there is no reason for a longer
// window than the request/response round-trip needs.
export const SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS = 10 * 60 * 1000; // 10 minutes

// Shared by BOTH the admin and tenant find-by-id handlers (previously
// duplicated inline in each) — signs the persisted UNSIGNED `file.url` per
// read via the cross-BC signed-url port. A signing error propagates
// (fail-closed): the caller never receives the document with a raw/unsigned
// url.
export function businessPartnerPortalSignSupplierDocumentFileUrl(
  supplierDocument: BusinessPartnerPortalSupplierDocument,
  signedUrl: IStorageAccountSignedUrl,
  expirationMs: number,
): BusinessPartnerPortalSupplierDocument {
  const file = supplierDocument.file as StorageAccountFileManagerFile | null | undefined;

  if (file?.visibility !== STORAGE_ACCOUNT_VISIBILITY.PRIVATE || !file.url) {
    return supplierDocument;
  }

  return {
    ...supplierDocument,
    file: { ...file, url: signedUrl.signReadUrl(file.url, expirationMs) },
  };
}
