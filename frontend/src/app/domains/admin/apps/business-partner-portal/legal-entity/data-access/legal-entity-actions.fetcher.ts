/**
 * Escape-hatch fetcher (`inject(Apollo)` directly) for the legal-entity row action not covered by
 * the generic CRUD config: the mailbox and archive connection tests and the archiving status. Mirrors the supplier-document actions
 * fetcher — a bare function rather than an injectable service.
 *
 * MUST be called from an Angular injection context (component constructor, field initializer, or
 * `runInInjectionContext`) — it calls `inject(Apollo)` internally.
 */
import { inject } from '@angular/core';
import {
  type BusinessPartnerPortalArchivingStatus,
  type BusinessPartnerPortalTestArchiveConnectionResult,
  type BusinessPartnerPortalTestMailboxConnectionResult,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import {
  getArchivingStatusLegalEntityQuery,
  testArchiveConnectionLegalEntityMutation,
  testMailboxConnectionLegalEntityMutation,
} from './legal-entity.graphql';

/**
 * Calls `businessPartnerPortalTestMailboxConnectionLegalEntity`. The backend tests the PERSISTED
 * configuration of the legal entity (it decrypts the saved credentials server-side), so the
 * payload carries only the id. A rejected credential is a result (`success: false` plus an
 * `errorCode`), not an error.
 */
export function mutateTestMailboxConnectionLegalEntity(
  id: string,
): Observable<BusinessPartnerPortalTestMailboxConnectionResult | null> {
  const apollo = inject(Apollo);
  return apollo
    .mutate({
      mutation: testMailboxConnectionLegalEntityMutation,
      variables: { payload: { id } },
    })
    .pipe(
      map((result) => result.data?.businessPartnerPortalTestMailboxConnectionLegalEntity ?? null),
    );
}

/**
 * Calls `businessPartnerPortalTestArchiveConnectionLegalEntity`. Like the mailbox test, the backend
 * tests the PERSISTED archive configuration, so the payload carries only the id, and a failed test
 * is a result (`success: false` plus an `errorCode`), not an error.
 */
export function mutateTestArchiveConnectionLegalEntity(
  id: string,
): Observable<BusinessPartnerPortalTestArchiveConnectionResult | null> {
  const apollo = inject(Apollo);
  return apollo
    .mutate({
      mutation: testArchiveConnectionLegalEntityMutation,
      variables: { payload: { id } },
    })
    .pipe(
      map((result) => result.data?.businessPartnerPortalTestArchiveConnectionLegalEntity ?? null),
    );
}

/**
 * Calls `businessPartnerPortalGetArchivingStatusLegalEntity`: whether the installation archives
 * invoices at all. Network-only, since it is a fact of the installation read once per screen.
 */
export function queryArchivingStatusLegalEntity(): Observable<BusinessPartnerPortalArchivingStatus | null> {
  const apollo = inject(Apollo);
  return apollo
    .query({ query: getArchivingStatusLegalEntityQuery, fetchPolicy: 'network-only' })
    .pipe(map((result) => result.data?.businessPartnerPortalGetArchivingStatusLegalEntity ?? null));
}
