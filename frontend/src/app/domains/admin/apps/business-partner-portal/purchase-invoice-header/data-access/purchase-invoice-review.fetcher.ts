/**
 * Escape-hatch fetchers (`inject(Apollo)` directly) for the purchase invoice review screen: the live
 * preview, the save, and the signed-URL read of the linked document. Same pattern as
 * `supplier-document/data-access/supplier-document-actions.fetcher.ts`: bare functions, no signals.
 *
 * MUST be called from an Angular injection context (component field initializer, constructor or
 * `runInInjectionContext`) — each function calls `inject(Apollo)` internally.
 */
import { inject } from '@angular/core';
import { type TypedDocumentNode } from '@apollo/client/core';
import { queryGet, resolveStorageFileUrl, type QueryStatement } from '@aurora';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalSavePurchaseInvoiceHeaderMutation,
  type FiscalTax,
  type FiscalTaxGroup,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import gql from 'graphql-tag';
import { map, type Observable } from 'rxjs';
import { TAX_LIST_CONFIG } from '../../../fiscal/tax';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../../business-partner';
import {
  findByIdQuery,
  previewPurchaseInvoiceHeaderQuery,
  savePurchaseInvoiceHeaderMutation,
  transitionPurchaseInvoiceHeaderMutation,
} from './purchase-invoice-header.graphql';
import { purchaseInvoiceHeaderReviewRelations } from './purchase-invoice-header.resolvers';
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
 * Runs the manual transition of the invoice to `toStateId` and returns the invoice as the
 * operation left it (the rules the entry state triggers have already run).
 */
export function transitionPurchaseInvoice(
  id: string,
  toStateId: string,
): Observable<BusinessPartnerPortalPurchaseInvoiceHeader> {
  const apollo = inject(Apollo);

  return apollo
    .mutate({
      mutation: transitionPurchaseInvoiceHeaderMutation,
      variables: { payload: { id, toStateId } },
    })
    .pipe(
      map((result) => {
        const transitioned = result.data?.businessPartnerPortalTransitionPurchaseInvoiceHeader;
        if (!transitioned) {
          throw new Error('The transition of the purchase invoice answered no invoice');
        }

        return transitioned as unknown as BusinessPartnerPortalPurchaseInvoiceHeader;
      }),
    );
}

/**
 * Only the file descriptor is read. The query is declared here, not imported from the
 * supplier-document module, because that module's data-access barrel reaches back to this one
 * (its resolvers import the invoice barrel) and would close an import cycle.
 */
const supplierDocumentFileQuery: TypedDocumentNode<
  { object?: { id: string; file?: unknown } | null },
  { id: string }
> = gql`
  query BusinessPartnerPortalReadSupplierDocumentFile($id: ID) {
    object: businessPartnerPortalFindSupplierDocumentById(id: $id) {
      id
      file
    }
  }
`;

/**
 * Reads the supplier document to get its file URL. The backend signs the URL per read with a
 * 10-minute expiration (BR-BPP-SUPPLIER-DOCUMENT-004), so the read bypasses the cache: a cached
 * answer would hand back an expired signature. The URL is never stored.
 */
export function readSupplierDocumentFileUrl(supplierDocumentId: string): Observable<string | null> {
  const apollo = inject(Apollo);

  return apollo
    .query({
      query: supplierDocumentFileQuery,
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

const SUPPLIER_PAGE_SIZE = 30;

/**
 * The suppliers assigned to a legal entity (pivot business-partner-legal-entity), optionally
 * narrowed by what the reviewer typed. The name of a business partner lives in its tenant, so the
 * tenant is loaded with it and the search looks at the tenant name and the tax id.
 */
export function readSuppliersOfLegalEntity(
  legalEntityId: string,
  search: string,
): Observable<BusinessPartnerPortalBusinessPartner[]> {
  const assigned = { legalEntities: { id: { eq: legalEntityId } } };
  const typed = search.trim();
  const where: QueryStatement['where'] = typed
    ? {
        and: [
          assigned,
          { or: [{ tenant: { name: { iLike: `%${typed}%` } } }, { tin: { iLike: `%${typed}%` } }] },
        ],
      }
    : assigned;

  return queryGet(BUSINESS_PARTNER_LIST_CONFIG.queryGet, BUSINESS_PARTNER_LIST_CONFIG.getKey, {
    query: { where, order: [{ field: 'tenant.name', dir: 'asc' }], limit: SUPPLIER_PAGE_SIZE },
    constraint: { relations: { tenant: true } },
  }) as Observable<BusinessPartnerPortalBusinessPartner[]>;
}

/** A catalog tax with its tax group, which the query requests through the `taxGroup` relation. */
export type PurchaseTaxCatalogRow = FiscalTax & { taxGroup: FiscalTaxGroup };

/** The active purchase-side taxes of a country: what a line of the invoice can carry. */
export function readPurchaseTaxCatalog(countryId: string): Observable<PurchaseTaxCatalogRow[]> {
  return queryGet(TAX_LIST_CONFIG.queryGet, TAX_LIST_CONFIG.getKey, {
    query: {
      where: {
        countryId: { eq: countryId },
        scope: { eq: 'PURCHASES' },
        isActive: { eq: true },
      },
      order: [{ field: 'name', dir: 'asc' }],
      relations: { taxGroup: true },
    },
  }) as Observable<PurchaseTaxCatalogRow[]>;
}

/**
 * Reads the invoice again with the very relations the detail resolver asks for (lines, taxes,
 * breakdown, state history, trace), bypassing the cache: after a save the screen shows what is
 * stored now, including what the rules evaluation changed.
 */
export function readPurchaseInvoiceForReview(
  id: string,
): Observable<BusinessPartnerPortalPurchaseInvoiceHeader | null> {
  const apollo = inject(Apollo);

  return apollo
    .query({
      query: findByIdQuery,
      variables: { id, constraint: { relations: purchaseInvoiceHeaderReviewRelations() } },
      fetchPolicy: 'network-only',
    })
    .pipe(
      map(
        (result) =>
          (result.data?.object ?? null) as BusinessPartnerPortalPurchaseInvoiceHeader | null,
      ),
    );
}
