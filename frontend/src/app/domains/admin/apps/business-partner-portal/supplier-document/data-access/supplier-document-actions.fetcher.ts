/**
 * Escape-hatch fetchers (`inject(Apollo)` directly) for supplier-document row
 * actions not covered by the generic CRUD config: single-file upload over the
 * GraphQL `Upload` scalar, and the validate/reject/recover status
 * transitions. Mirrors the `toggleReportFavorite` pattern in
 * `reporting/report-catalog/data-access/toggle-favorite.fetcher.ts` — bare
 * functions rather than an injectable service, since this module has no
 * other custom-mutation surface yet.
 *
 * MUST be called from an Angular injection context (component constructor,
 * field initializer, or `runInInjectionContext`) — each function calls
 * `inject(Apollo)` internally.
 */
import { inject } from '@angular/core';
import {
  type BusinessPartnerPortalSupplierDocument,
  type BusinessPartnerPortalSupplierDocumentDocumentTypeEnum,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import {
  recoverSupplierDocumentMutation,
  rejectSupplierDocumentMutation,
  uploadFilesSupplierDocumentMutation,
  validateSupplierDocumentMutation,
} from './supplier-document.graphql';

/**
 * Payload for `mutateUploadFilesSupplierDocument`. Matches the backend's
 * `BusinessPartnerPortalUploadFilesSupplierDocumentInput` (admin variant —
 * the receiving `legalEntityId` is explicit and there is no supplier/tenant,
 * unlike the `...Tenant` variant which derives them from the caller's
 * session). The handler accepts exactly
 * ONE file per call (`file` is a single jsonb column on the aggregate), so
 * this fetcher wraps it into the backend's `files: [...]` array of one.
 */
export interface SupplierDocumentUploadFilePayload {
  id: string;
  legalEntityId: string;
  documentNumber?: string;
  documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum;
  supplierInvoiceNumber?: string;
  supplierInvoiceDate?: string;
  supplierInvoiceAmount?: number;
  currencyCode?: string;
  supplierNotes?: string;
  file: File;
  relativePathSegments: string[];
  containerName?: string;
}

/**
 * Calls `businessPartnerPortalUploadFilesSupplierDocument` for a single file,
 * creating one new supplier-document row. Intended to be invoked once per
 * file from `ProgressUploaderService.uploadFiles`.
 */
export function mutateUploadFilesSupplierDocument(
  payload: SupplierDocumentUploadFilePayload,
): Observable<BusinessPartnerPortalSupplierDocument | null> {
  const apollo = inject(Apollo);
  const { file, relativePathSegments, containerName, ...documentPayload } = payload;

  return apollo
    .mutate<{
      businessPartnerPortalUploadFilesSupplierDocument: BusinessPartnerPortalSupplierDocument;
    }>({
      mutation: uploadFilesSupplierDocumentMutation,
      context: { headers: { 'Apollo-Require-Preflight': 'true' } },
      variables: {
        payload: {
          ...documentPayload,
          files: [
            {
              id: crypto.randomUUID(),
              file,
              relativePathSegments,
              containerName,
            },
          ],
        },
      },
    })
    .pipe(map((result) => result.data?.businessPartnerPortalUploadFilesSupplierDocument ?? null));
}

/** Calls `businessPartnerPortalValidateSupplierDocument` for the given document id. */
export function mutateValidateSupplierDocument(id: string): Observable<boolean> {
  const apollo = inject(Apollo);
  return apollo
    .mutate<{ businessPartnerPortalValidateSupplierDocument: boolean }>({
      mutation: validateSupplierDocumentMutation,
      variables: { payload: { id } },
    })
    .pipe(map((result) => result.data?.businessPartnerPortalValidateSupplierDocument ?? false));
}

/**
 * Calls `businessPartnerPortalRejectSupplierDocument`. `rejectionNotes` is
 * REQUIRED by the caller-facing UI (the backend field itself is optional,
 * but the reject dialog enforces it — a rejection without a reason is not a
 * useful audit trail for the supplier).
 */
export function mutateRejectSupplierDocument(
  id: string,
  rejectionNotes: string,
): Observable<boolean> {
  const apollo = inject(Apollo);
  return apollo
    .mutate<{ businessPartnerPortalRejectSupplierDocument: boolean }>({
      mutation: rejectSupplierDocumentMutation,
      variables: { payload: { id, rejectionNotes } },
    })
    .pipe(map((result) => result.data?.businessPartnerPortalRejectSupplierDocument ?? false));
}

/** Calls `businessPartnerPortalRecoverSupplierDocument` for the given document id. */
export function mutateRecoverSupplierDocument(id: string): Observable<boolean> {
  const apollo = inject(Apollo);
  return apollo
    .mutate<{ businessPartnerPortalRecoverSupplierDocument: boolean }>({
      mutation: recoverSupplierDocumentMutation,
      variables: { payload: { id } },
    })
    .pipe(map((result) => result.data?.businessPartnerPortalRecoverSupplierDocument ?? false));
}
