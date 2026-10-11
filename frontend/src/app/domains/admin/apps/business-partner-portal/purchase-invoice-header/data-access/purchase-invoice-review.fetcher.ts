/**
 * Escape-hatch fetchers (`inject(Apollo)` directly) for the purchase invoice review screen: the live
 * preview, the save, and the signed-URL read of the linked document. Same pattern as
 * `supplier-document/data-access/supplier-document-actions.fetcher.ts`: bare functions, no signals.
 *
 * MUST be called from an Angular injection context (component field initializer, constructor or
 * `runInInjectionContext`) — each function calls `inject(Apollo)` internally.
 */
import { inject } from '@angular/core';
import { resolveStorageFileUrl } from '@aurora';
import {
  type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
  type BusinessPartnerPortalSavePurchaseInvoiceHeaderMutation,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import { findByIdQuery as findSupplierDocumentByIdQuery } from '../../supplier-document/data-access';
import {
  previewPurchaseInvoiceHeaderQuery,
  savePurchaseInvoiceHeaderMutation,
} from './purchase-invoice-header.graphql';
import {
  type PurchaseInvoiceReviewPreview,
  type ReviewSavePayload,
} from './purchase-invoice-review.derive';

export type SavedPurchaseInvoice = NonNullable<
  BusinessPartnerPortalSavePurchaseInvoiceHeaderMutation['businessPartnerPortalSavePurchaseInvoiceHeader']
>;

/** Asks the backend to derive the amounts, warnings and tax id verdicts; it writes nothing. */
export function previewPurchaseInvoiceReview(
  payload: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
): Observable<PurchaseInvoiceReviewPreview> {
  const apollo = inject(Apollo);

  return apollo
    .query({
      query: previewPurchaseInvoiceHeaderQuery,
      variables: { payload },
      // Every keystroke is a new derivation: a cached answer would show stale amounts.
      fetchPolicy: 'network-only',
    })
    .pipe(
      map((result) => {
        const preview = result.data?.businessPartnerPortalPreviewPurchaseInvoiceHeader;
        if (!preview) throw new Error('The preview of the purchase invoice came back empty');

        return preview;
      }),
    );
}

/** Saves the whole edited invoice in one transaction and returns it as stored. */
export function savePurchaseInvoiceReview(
  payload: ReviewSavePayload,
): Observable<SavedPurchaseInvoice> {
  const apollo = inject(Apollo);

  return apollo
    .mutate({ mutation: savePurchaseInvoiceHeaderMutation, variables: { payload } })
    .pipe(
      map((result) => {
        const saved = result.data?.businessPartnerPortalSavePurchaseInvoiceHeader;
        if (!saved) throw new Error('The save of the purchase invoice answered no invoice');

        return saved;
      }),
    );
}

/**
 * Reads the supplier document to get its file URL. The backend signs the URL per read with a
 * 10-minute expiration (BR-BPP-SUPPLIER-DOCUMENT-004), so the read bypasses the cache: a cached
 * answer would hand back an expired signature. The URL is never stored.
 */
export function readSupplierDocumentFileUrl(supplierDocumentId: string): Observable<string | null> {
  const apollo = inject(Apollo);

  return apollo
    .query({
      query: findSupplierDocumentByIdQuery,
      variables: { id: supplierDocumentId },
      fetchPolicy: 'network-only',
    })
    .pipe(
      map((result) => {
        const file = result.data?.object?.file as { url?: string | null } | null | undefined;

        return resolveStorageFileUrl(file?.url);
      }),
    );
}
