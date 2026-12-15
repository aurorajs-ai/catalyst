import { randomUUID } from 'node:crypto';
// lodash has no named ESM exports — default import + property access (packages/core-back/CLAUDE.md).
import lodash from 'lodash';
import {
  AuditingRecord,
  AuditingSideEffectEvent,
  AuditingWriter,
  LiteralObject,
  RequestContext,
  RequestContextActorKind,
} from '../../../domain/index.js';

/** Columns excluded from every audited entity, whatever its declaration says. */
const ALWAYS_EXCLUDED_FIELDS = ['createdAt', 'updatedAt', 'deletedAt'];

export const AUDITING_MASKED_VALUE = '[masked]';

/**
 * Generated audit declaration of one repository. `maskedFields` already holds the declared list plus
 * every `secret`/`password`/`encrypted` property, minus `excludedFields` (computed by the CLI).
 */
export interface RepositoryAuditing {
  writer: AuditingWriter;
  excludedFields: readonly string[];
  maskedFields: readonly string[];
}

/** Who made the change, read once from the request context. */
export interface AuditingIdentity {
  actorKind: RequestContextActorKind | null;
  actorId: string | null;
  impersonatedBy: string | null;
  tenantIds: string[];
  correlationId: string;
}

/** Input of {@link DrizzleAuditingAgent.registerSideEffect}. */
export interface DrizzleSideEffectInput {
  auditing: RepositoryAuditing;
  identity: AuditingIdentity;
  /** The transaction of the audited write; the writer inserts on it. */
  transaction: unknown;
  event: AuditingSideEffectEvent;
  modelPath: string;
  modelName: string;
  /** The affected rows, as the write returned them (the pre-read rows for DELETED). */
  rows: LiteralObject[];
  /**
   * The prior state of the rows of an update event, read before the write on the same transaction
   * (Drizzle provides no `_previousDataValues`). Paired with `rows` by `id`.
   */
  previousRows?: LiteralObject[];
}

/**
 * Builds the audit records of a write and hands them to the {@link AuditingWriter}. Drizzle has NO
 * lifecycle hooks, so the repository write paths invoke it EXPLICITLY. One record per affected row;
 * `oldValue`/`newValue` hold whole columns, only those that differ on an update; excluded fields
 * never reach a record and masked fields reach it only as {@link AUDITING_MASKED_VALUE}.
 */
export class DrizzleAuditingAgent {
  /**
   * Throws `RequestContextNotOpenError` outside an open context. The repository helper calls it
   * before opening any transaction, so nothing is written without an identity.
   */
  static readIdentity(): AuditingIdentity {
    const actor = RequestContext.actor;
    return {
      actorKind: actor ? actor.kind : null,
      actorId: actor ? actor.id : null,
      impersonatedBy: RequestContext.impersonatedBy,
      tenantIds: [...RequestContext.tenants],
      correlationId: RequestContext.correlationId,
    };
  }

  static async registerSideEffect(input: DrizzleSideEffectInput): Promise<void> {
    const { auditing, identity, event, modelPath, modelName, rows, previousRows } = input;
    const excluded = new Set([...ALWAYS_EXCLUDED_FIELDS, ...auditing.excludedFields]);
    const masked = new Set(auditing.maskedFields.filter((field) => !excluded.has(field)));
    const previousById = new Map((previousRows ?? []).map((row) => [row.id, row]));
    const createdAt = new Date().toISOString();

    const records: AuditingRecord[] = [];
    for (const row of rows) {
      const values = DrizzleAuditingAgent.buildValues(
        event,
        row,
        previousById.get(row.id) ?? {},
        excluded,
        masked,
      );
      if (!values) continue;

      records.push({
        id: randomUUID(),
        event,
        modelPath,
        modelName,
        auditableId: row.id ?? null,
        oldValue: values.oldValue,
        newValue: values.newValue,
        actorKind: identity.actorKind,
        actorId: identity.actorId,
        impersonatedBy: identity.impersonatedBy,
        tenantIds: [...identity.tenantIds],
        correlationId: identity.correlationId,
        createdAt,
      });
    }

    if (records.length === 0) return;

    await auditing.writer.write(records, { transaction: input.transaction });
  }

  /** Null when the row leaves nothing to record (an update whose delta is empty). */
  private static buildValues(
    event: AuditingSideEffectEvent,
    row: LiteralObject,
    previous: LiteralObject,
    excluded: ReadonlySet<string>,
    masked: ReadonlySet<string>,
  ): { oldValue: LiteralObject | null; newValue: LiteralObject | null } | null {
    switch (event) {
      case AuditingSideEffectEvent.CREATED:
      case AuditingSideEffectEvent.BULK_CREATED:
      case AuditingSideEffectEvent.UPSERTED:
        return { oldValue: null, newValue: DrizzleAuditingAgent.snapshot(row, excluded, masked) };

      case AuditingSideEffectEvent.DELETED:
      case AuditingSideEffectEvent.BULK_DELETED:
        return { oldValue: DrizzleAuditingAgent.snapshot(row, excluded, masked), newValue: null };

      case AuditingSideEffectEvent.UPDATED:
      case AuditingSideEffectEvent.BULK_UPDATED:
        return DrizzleAuditingAgent.delta(row, previous, excluded, masked);
    }
  }

  /** The whole row without excluded columns; a masked column appears only when it holds a value. */
  private static snapshot(
    row: LiteralObject,
    excluded: ReadonlySet<string>,
    masked: ReadonlySet<string>,
  ): LiteralObject {
    const snapshot: LiteralObject = {};
    for (const [column, value] of Object.entries(row)) {
      if (excluded.has(column)) continue;
      if (masked.has(column)) {
        if (value !== null && value !== undefined) snapshot[column] = AUDITING_MASKED_VALUE;
        continue;
      }
      snapshot[column] = value;
    }
    return snapshot;
  }

  /** Columns that differ by deep equality, each whole; a changed masked column is masked. */
  private static delta(
    row: LiteralObject,
    previous: LiteralObject,
    excluded: ReadonlySet<string>,
    masked: ReadonlySet<string>,
  ): { oldValue: LiteralObject; newValue: LiteralObject } | null {
    const oldValue: LiteralObject = {};
    const newValue: LiteralObject = {};

    for (const column of new Set([...Object.keys(previous), ...Object.keys(row)])) {
      if (excluded.has(column)) continue;
      if (lodash.isEqual(previous[column], row[column])) continue;

      if (masked.has(column)) {
        oldValue[column] = AUDITING_MASKED_VALUE;
        newValue[column] = AUDITING_MASKED_VALUE;
        continue;
      }
      oldValue[column] = previous[column];
      newValue[column] = row[column];
    }

    return Object.keys(newValue).length === 0 ? null : { oldValue, newValue };
  }
}
