/**
 * Escape-hatch fetchers (`inject(Apollo)` directly) for the `additionalApis` of
 * tools/mailbox, which the generic CRUD config does not cover: the secret template and the
 * connection tests (stored and unsaved). Bare functions, like the legal-entity actions fetcher.
 *
 * MUST be called from an Angular injection context (component constructor, field initializer, or
 * `runInInjectionContext`) — each one calls `inject(Apollo)` internally.
 */
import { inject } from '@angular/core';
import {
  type ToolsMailboxConnectionTestResult,
  type ToolsMailboxDirectionEnum,
  type ToolsTestUnsavedInboundConnectionMailboxInput,
  type ToolsTestUnsavedOutboundConnectionMailboxInput,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import {
  getSecretTemplateMailboxQuery,
  testInboundConnectionMailboxMutation,
  testOutboundConnectionMailboxMutation,
  testUnsavedInboundConnectionMailboxMutation,
  testUnsavedOutboundConnectionMailboxMutation,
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

/**
 * Calls `toolsTestUnsavedInboundConnectionMailbox`: tests the inbound secret typed in the form,
 * BEFORE it is saved. Stateless: no row is read or written, so no status changes.
 */
export function mutateTestUnsavedInboundConnectionMailbox(
  payload: ToolsTestUnsavedInboundConnectionMailboxInput,
): Observable<ToolsMailboxConnectionTestResult | null> {
  const apollo = inject(Apollo);
  return apollo
    .mutate({
      mutation: testUnsavedInboundConnectionMailboxMutation,
      variables: { payload },
    })
    .pipe(map((result) => result.data?.toolsTestUnsavedInboundConnectionMailbox ?? null));
}

/**
 * Calls `toolsTestUnsavedOutboundConnectionMailbox`: sends a REAL test e-mail to `recipient`
 * through the outbound secret typed in the form, BEFORE it is saved. Stateless, like the inbound one.
 */
export function mutateTestUnsavedOutboundConnectionMailbox(
  payload: ToolsTestUnsavedOutboundConnectionMailboxInput,
): Observable<ToolsMailboxConnectionTestResult | null> {
  const apollo = inject(Apollo);
  return apollo
    .mutate({
      mutation: testUnsavedOutboundConnectionMailboxMutation,
      variables: { payload },
    })
    .pipe(map((result) => result.data?.toolsTestUnsavedOutboundConnectionMailbox ?? null));
}
