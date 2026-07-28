import { AuditingMeta, AuditingSideEffectEvent, LiteralObject } from '../../../domain';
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
export declare class DrizzleAuditingAgent {
    static registerSideEffect({ auditing, event, modelPath, modelName, data, previousData, }: DrizzleSideEffectInput): void;
    private static parseObject;
}
//# sourceMappingURL=drizzle-auditing-agent.d.ts.map