import { Logger } from '@nestjs/common';
// lodash has no named ESM exports — default import + property access (packages/core-back/CLAUDE.md).
import lodash from 'lodash';
import {
  AuditingMeta,
  AuditingSideEffectEvent,
  DateTime,
  LiteralObject,
  Obj,
} from '../../../domain/index.js';

/** Columns excluded from audit payloads, matching the Sequelize agent. */
const EXCLUDED_COLUMNS = ['createdAt', 'updatedAt', 'deletedAt'];

/** Input of {@link DrizzleAuditingAgent.registerSideEffect}. */
export interface DrizzleSideEffectInput {
  /** The auditing meta from the write options — absent means the write is not audited. */
  auditing?: AuditingMeta;
  event: AuditingSideEffectEvent;
  modelPath: string;
  modelName: string;
  /** The affected row(s) — recovered via the write's `.returning()` (or the pre-read row for DELETED). */
  data: LiteralObject | LiteralObject[];
  /**
   * The prior row state for UPDATED events — read before the write, because
   * Drizzle provides no `_previousDataValues`.
   */
  previousData?: LiteralObject | LiteralObject[];
}

/**
 * Drizzle successor of `SequelizeAuditingAgent`. Drizzle has NO lifecycle
 * hooks, so this agent is invoked EXPLICITLY from the repository write paths
 * (no `@Auditable` decorator). It preserves the exact event shape the
 * Sequelize agent emits: same `AuditingSideEffectEvent` values, `auditableId`,
 * `oldValue`/`newValue` as `Obj.diff` deltas, delivered through
 * `auditingMeta.auditingRunner.create(...)`.
 */
export class DrizzleAuditingAgent {
  static registerSideEffect({
    auditing,
    event,
    modelPath,
    modelName,
    data,
    previousData,
  }: DrizzleSideEffectInput): void {
    if (!auditing) {
      Logger.log(`Event ${event} of ${modelName} model, is not audited`, DrizzleAuditingAgent.name);
      return;
    }

    // upsert returns an array of rows, but only one record is upserted (parity with Sequelize)
    if (event === AuditingSideEffectEvent.UPSERTED && Array.isArray(data) && data.length > 0) {
      data = data[0];
    }

    let dataValues: any;
    let previousDataValues: any;

    if (
      event === AuditingSideEffectEvent.CREATED ||
      event === AuditingSideEffectEvent.UPDATED ||
      event === AuditingSideEffectEvent.DELETED ||
      event === AuditingSideEffectEvent.RESTORED ||
      event === AuditingSideEffectEvent.UPSERTED
    ) {
      dataValues = lodash.omit(data as LiteralObject, EXCLUDED_COLUMNS);
      previousDataValues = lodash.omit((previousData as LiteralObject) ?? {}, EXCLUDED_COLUMNS);
    }

    if (event === AuditingSideEffectEvent.BULK_CREATED) {
      dataValues = (data as LiteralObject[]).map((item) => lodash.omit(item, EXCLUDED_COLUMNS));
      previousDataValues = ((previousData as LiteralObject[]) ?? []).map((item) =>
        lodash.omit(item, EXCLUDED_COLUMNS),
      );
    }

    const now = DateTime.nowTimestamp();
    let oldValue: any = {};
    let newValue: any = {};
    let auditableId;

    switch (event) {
      case AuditingSideEffectEvent.CREATED:
        newValue = dataValues;
        auditableId = dataValues.id;
        break;

      case AuditingSideEffectEvent.BULK_CREATED:
        newValue = dataValues;
        break;

      case AuditingSideEffectEvent.UPDATED:
        newValue = Obj.diff(
          DrizzleAuditingAgent.parseObject(dataValues),
          DrizzleAuditingAgent.parseObject(previousDataValues),
        );
        oldValue = Obj.diff(
          DrizzleAuditingAgent.parseObject(previousDataValues),
          DrizzleAuditingAgent.parseObject(dataValues),
        );
        auditableId = dataValues.id;
        break;

      case AuditingSideEffectEvent.DELETED:
        oldValue = dataValues;
        auditableId = dataValues.id;
        break;
    }

    // execute auditing runner
    auditing.auditingRunner!.create(
      auditing,
      now,
      event,
      modelPath,
      modelName,
      auditableId,
      oldValue,
      newValue,
    );
  }

  private static parseObject(object: any): any {
    return JSON.parse(JSON.stringify(object));
  }
}
