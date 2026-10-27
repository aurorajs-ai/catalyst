/**
 * Escape-hatch fetchers (`inject(Apollo)` directly) for the three `additionalApis` of
 * tools/mailbox, which the generic CRUD config does not cover: the secret template and the two
 * connection tests. Bare functions, like the legal-entity actions fetcher.
 *
 * MUST be called from an Angular injection context (component constructor, field initializer, or
 * `runInInjectionContext`) — each one calls `inject(Apollo)` internally.
 */
import { inject } from '@angular/core';
import {
  type ToolsMailboxConnectionTestResult,
  type ToolsMailboxDirectionEnum,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import {
  getSecretTemplateMailboxQuery,
  testInboundConnectionMailboxMutation,
  testOutboundConnectionMailboxMutation,
} from './mailbox.graphql';

/**
 * Calls `toolsGetSecretTemplateMailbox`: the JSON template of the secret of one provider and
 * direction. Network-only, because the template is a server-side fact, not cache state.
 */
export function queryGetSecretTemplateMailbox(
  direction: ToolsMailboxDirectionEnum,
  provider: string,
): Observable<string | null> {
  const apollo = inject(Apollo);
  return apollo
    .query({
      query: getSecretTemplateMailboxQuery,
      variables: { direction, provider },
      fetchPolicy: 'network-only',
    })
    .pipe(map((result) => result.data?.toolsGetSecretTemplateMailbox?.template ?? null));
}

/**
 * Calls `toolsTestInboundConnectionMailbox`. The backend tests the PERSISTED secret, so the payload
 * carries only the id. A refused credential is a result (`success: false` plus `errorCode`).
 */
export function mutateTestInboundConnectionMailbox(
  id: string,
): Observable<ToolsMailboxConnectionTestResult | null> {
  const apollo = inject(Apollo);
  return apollo
    .mutate({
      mutation: testInboundConnectionMailboxMutation,
      variables: { payload: { id } },
    })
    .pipe(map((result) => result.data?.toolsTestInboundConnectionMailbox ?? null));
}

/**
 * Calls `toolsTestOutboundConnectionMailbox`: sends a REAL test e-mail to `recipient` through the
 * saved outbound configuration.
 */
export function mutateTestOutboundConnectionMailbox(
  id: string,
  recipient: string,
): Observable<ToolsMailboxConnectionTestResult | null> {
  const apollo = inject(Apollo);
  return apollo
    .mutate({
      mutation: testOutboundConnectionMailboxMutation,
      variables: { payload: { id, recipient } },
    })
    .pipe(map((result) => result.data?.toolsTestOutboundConnectionMailbox ?? null));
}
