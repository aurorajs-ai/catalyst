/**
 * Escape-hatch fetcher (`inject(Apollo)` directly) for the legal-entity row action not covered by
 * the generic CRUD config: the mailbox connection test. Mirrors the supplier-document actions
 * fetcher — a bare function rather than an injectable service.
 *
 * MUST be called from an Angular injection context (component constructor, field initializer, or
 * `runInInjectionContext`) — it calls `inject(Apollo)` internally.
 */
import { inject } from '@angular/core';
import { type BusinessPartnerPortalTestMailboxConnectionResult } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import { testMailboxConnectionLegalEntityMutation } from './legal-entity.graphql';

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
