import { RequestContextActorKind } from '../request-context/request-context.js';
import { AuditingSideEffectEvent } from '../types/index.js';

/** One immutable row of the data-change audit log, built by the agent and persisted by the writer. */
export interface AuditingRecord {
  id: string;
  event: AuditingSideEffectEvent;
  modelPath: string;
  modelName: string;
  /** Null only for an aggregate without an `id` (composite-key pivot). */
  auditableId: string | null;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  /** Null for a context without actor. */
  actorKind: RequestContextActorKind | null;
  actorId: string | null;
  impersonatedBy: string | null;
  /** A copied array, never null: a NULL element inside `uuid[]` breaks the GraphQL list type. */
  tenantIds: string[];
  correlationId: string;
  createdAt: string;
}

export interface AuditingWriteOptions {
  /** The transaction of the audited write: the records commit or roll back with the change. */
  transaction: unknown;
}

/**
 * Port that persists audit records. It only inserts: masking and exclusion happen in the agent
 * before the records reach it, so a second implementation cannot skip them.
 */
export abstract class AuditingWriter {
  abstract write(records: AuditingRecord[], options: AuditingWriteOptions): Promise<void>;
}
