import {
  AuditingHttpCommunicationActorKindEnum,
  AuditingHttpCommunicationCaptureLevelEnum,
} from '@api/graphql.js';
import {
  HTTP_COMMUNICATION_ERROR_MAX_LENGTH,
  HTTP_COMMUNICATION_URL_MAX_LENGTH,
  cutToLength,
  normalizeHeaders,
  processBody,
  replaceNul,
  type AuditingHttpCommunicationRecord,
} from '@app/auditing/http-communication/index.js';
import { REQUEST_CONTEXT_ACTOR_KIND, type RequestContextActorKind } from '@aurorajs.dev/core-back';
import type { HttpMonitorDeclaration } from '@bridges/auditing/http-communication/ports/index.js';
import { randomUUID } from 'node:crypto';

/** The context kinds are lowercase, the enum of the column is uppercase: no key lookup can bridge them. */
const ACTOR_KIND: Record<RequestContextActorKind, AuditingHttpCommunicationActorKindEnum> = {
  [REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT]: AuditingHttpCommunicationActorKindEnum.ACCOUNT,
  [REQUEST_CONTEXT_ACTOR_KIND.SYSTEM]: AuditingHttpCommunicationActorKindEnum.SYSTEM,
  [REQUEST_CONTEXT_ACTOR_KIND.ANONYMOUS]: AuditingHttpCommunicationActorKindEnum.ANONYMOUS,
};

export interface CaptureIdentity {
  actorKind: RequestContextActorKind | null;
  actorId: string | null;
  impersonatedBy: string | null;
  tenantIds: string[];
  correlationId: string;
}

/** Everything read at the start of a call: the identity, the key and the clocks. */
export interface CaptureSeed {
  identity: CaptureIdentity;
  businessKey: string | null;
  /** `performance.now()` at the start, for the duration. */
  startedAtMs: number;
  /** Wall clock at the start, stored as the record's `startedAt`. */
  startedAtIso: string;
}

/** A body as the capture saw it; `text` is undefined when it was not retained. */
export interface CapturedBody {
  contentType: string | undefined;
  text: string | undefined;
  byteLength: number;
}

export interface CapturedCall {
  method: string;
  url: string;
  status: number | null;
  error: string | null;
  requestHeaders: unknown;
  responseHeaders: unknown;
  requestBody: CapturedBody | null;
  responseBody: CapturedBody | null;
  /** `performance.now()` when the call ended, when the record is built later than the end. */
  endedAtMs?: number;
}

const NO_BODY = { body: null, size: null, truncated: false };

function bodyColumns(
  part: CapturedBody | null,
  maskedBodyFields: readonly string[],
): { body: string | null; size: number | null; truncated: boolean } {
  if (!part) return NO_BODY;
  const text = part.text === undefined ? undefined : replaceNul(part.text);
  return processBody({ ...part, text }, maskedBodyFields);
}

/**
 * Builds the row from what the capture saw. At `METADATA` level no header and no body is read, so
 * nothing sensitive is ever held in memory for those integrations.
 *
 * @rule BR-AUDITING-HTTP-COMMUNICATION-001 — the level decides whether headers and bodies are kept.
 * @rule BR-AUDITING-HTTP-COMMUNICATION-002 — sensitive headers and declared body fields are masked
 * before each body is truncated.
 */
export function buildHttpCommunicationRecord(
  declaration: HttpMonitorDeclaration,
  seed: CaptureSeed,
  call: CapturedCall,
): AuditingHttpCommunicationRecord {
  const isPayload = declaration.level === 'PAYLOAD';
  const masked = declaration.maskedBodyFields ?? [];
  const request = bodyColumns(isPayload ? call.requestBody : null, masked);
  const response = bodyColumns(isPayload ? call.responseBody : null, masked);
  const { identity } = seed;

  return {
    id: randomUUID(),
    system: declaration.system,
    captureLevel: AuditingHttpCommunicationCaptureLevelEnum[declaration.level],
    method: call.method.toUpperCase(),
    url: cutToLength(replaceNul(call.url), HTTP_COMMUNICATION_URL_MAX_LENGTH),
    status: call.status,
    durationMs: Math.max(0, Math.round((call.endedAtMs ?? performance.now()) - seed.startedAtMs)),
    error:
      call.error === null
        ? null
        : cutToLength(replaceNul(call.error), HTTP_COMMUNICATION_ERROR_MAX_LENGTH),
    actorKind: identity.actorKind === null ? null : ACTOR_KIND[identity.actorKind],
    actorId: identity.actorId === null ? null : replaceNul(identity.actorId),
    impersonatedBy: identity.impersonatedBy,
    tenantIds: identity.tenantIds,
    correlationId: replaceNul(identity.correlationId),
    businessKey: seed.businessKey === null ? null : replaceNul(seed.businessKey),
    requestHeaders: isPayload ? normalizeHeaders(call.requestHeaders) : null,
    responseHeaders:
      isPayload && call.status !== null ? normalizeHeaders(call.responseHeaders) : null,
    requestBody: request.body,
    responseBody: response.body,
    requestBodySize: request.size,
    responseBodySize: response.size,
    requestBodyTruncated: request.truncated,
    responseBodyTruncated: response.truncated,
    startedAt: seed.startedAtIso,
  };
}
