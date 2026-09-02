import { IRepository, QueryStatement } from '../../../../domain/persistence';
import { Pagination } from '../../../../domain/shared';
import { AuditingSideEffectEvent, HandlerMeta, HookResponse, LiteralObject } from '../../../../domain/types';
import { MaskedPropertyQueryExemption } from '../../../../modules/type-handlers/masked-properties/masked-property-exemption';
import { DrizzleRepositoryBase } from './drizzle-base.repository';
/**
 * Drizzle successor of `SequelizeCatalystRepository`: the plain-row flavored
 * repository (HandlerMeta, no mapper, five generics for masked-field inputs).
 * Because catalyst models are declared with `timestamps: false` — and Drizzle
 * never auto-stamps anything — it hand-stamps `createdAt`/`updatedAt` on
 * every write when the table declares those columns, preserving the Sequelize
 * catalyst behavior.
 */
export declare abstract class DrizzleCatalystRepository<ModelClass extends object, Aggregate extends Record<string, any> = Record<string, any>, CreateInput extends Record<string, any> = Aggregate, UpdateByIdInput extends Record<string, any> = Aggregate, UpdateInput extends Record<string, any> = Aggregate> extends DrizzleRepositoryBase implements IRepository {
    paginate({ queryStatement, constraint, handlerMeta, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<Pagination<Aggregate>>;
    countStatementPaginateHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    composeStatementPaginateHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    find({ queryStatement, constraint, handlerMeta, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<Aggregate | null>;
    composeStatementFindHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    findById(id: string | undefined, { constraint, handlerMeta, findArguments, exemption, }?: {
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        findArguments?: LiteralObject;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<Aggregate | null>;
    composeStatementFindByIdHook(queryStatement: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    get({ queryStatement, constraint, handlerMeta, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<Aggregate[]>;
    composeStatementGetHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    count({ queryStatement, constraint, handlerMeta, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<number>;
    composeStatementCountHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    max(column: string, { queryStatement, constraint, handlerMeta, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<number>;
    composeStatementMaxHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    min(column: string, { queryStatement, constraint, handlerMeta, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<number>;
    composeStatementMinHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    sum(column: string, { queryStatement, constraint, handlerMeta, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<number>;
    composeStatementSumHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    /**
     * Write-path guard seam — the twin of the `composeStatement*Hook` family above, with the same
     * one-line default: assert, then return the statement unchanged. It exists because EVERY write
     * operation that accepts a wire-reachable `queryStatement`/`constraint` reproduced the prefix
     * oracle on a WRITE permission alone: `updateById` and `deleteById` as a clean 200-vs-404
     * binary, and `update` / `updateAndIncrement` / `delete` worse still, COMMITTING the row before
     * the guarded read that followed reported 403 — an extraction oracle plus an irreversible
     * mutation on a request that reports failure. All five run BEFORE any SQL is issued, so a
     * rejected request mutates and deletes nothing. The guarantee of this guard is therefore NOT
     * read-only.
     */
    composeStatementUpdateByIdHook(queryStatement: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    composeStatementUpdateHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    composeStatementDeleteHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    composeStatementDeleteByIdHook(queryStatement: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    composeStatementUpdateAndIncrementHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta, exemption?: MaskedPropertyQueryExemption): HookResponse;
    create(aggregate: CreateInput, { createOptions, dataFactory, finderQueryStatement, }?: {
        createOptions?: LiteralObject;
        dataFactory?: (aggregate: CreateInput) => LiteralObject;
        finderQueryStatement?: (aggregate: CreateInput) => QueryStatement;
    }): Promise<void>;
    createdAggregateHook(_aggregate: CreateInput, _model: ModelClass, _createOptions?: LiteralObject): Promise<void>;
    insert(aggregates: CreateInput[], { insertOptions, dataFactory, }?: {
        insertOptions?: LiteralObject;
        dataFactory?: (aggregate: CreateInput) => LiteralObject;
    }): Promise<void>;
    insertedAggregateHook(_aggregates: CreateInput[], _insertOptions?: LiteralObject): Promise<void>;
    updateById(aggregate: UpdateByIdInput, { updateByIdOptions, constraint, handlerMeta, dataFactory, findArguments, exemption, }?: {
        updateByIdOptions?: LiteralObject;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        dataFactory?: (aggregate: UpdateByIdInput) => LiteralObject;
        findArguments?: LiteralObject;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<void>;
    updatedByIdAggregateHook(_aggregate: UpdateByIdInput, _model: ModelClass, _updateByIdOptions?: LiteralObject): Promise<void>;
    update(aggregate: UpdateInput, { updateOptions, queryStatement, constraint, handlerMeta, dataFactory, exemption, }?: {
        updateOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        dataFactory?: (aggregate: UpdateInput) => LiteralObject;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<void>;
    updatedAggregateHook(_aggregate: UpdateInput, _models: LiteralObject[], _updateOptions?: LiteralObject): Promise<void>;
    updateAndIncrement(aggregate: UpdateInput, { updateAndIncrementOptions, queryStatement, constraint, handlerMeta, dataFactory, exemption, }?: {
        updateAndIncrementOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        dataFactory?: (aggregate: UpdateInput) => LiteralObject;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<void>;
    updateAndIncrementAggregateHook(_aggregate: UpdateInput, _models: LiteralObject[], _updateAndIncrementOptions?: LiteralObject): Promise<void>;
    upsert(aggregate: CreateInput, { upsertOptions, dataFactory, }?: {
        upsertOptions?: LiteralObject;
        dataFactory?: (aggregate: CreateInput) => LiteralObject;
    }): Promise<void>;
    upsertedAggregateHook(_aggregates: CreateInput, _upsertOptions?: LiteralObject): Promise<void>;
    deleteById(id: string | undefined, { deleteOptions, constraint, handlerMeta, findArguments, exemption, }?: {
        deleteOptions?: LiteralObject;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        findArguments?: LiteralObject;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<void>;
    delete({ deleteOptions, queryStatement, constraint, handlerMeta, exemption, }?: {
        deleteOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<void>;
    protected registerAudit(event: AuditingSideEffectEvent, options: LiteralObject | undefined, data: LiteralObject | LiteralObject[], previousData?: LiteralObject | LiteralObject[]): void;
    protected registerBulkUpdateAudit(options: LiteralObject | undefined, models: LiteralObject[], previousModels: LiteralObject[]): void;
    /**
     * Stamps createdAt/updatedAt timestamps on the data object only if the
     * table declares those columns — Drizzle never auto-stamps, and catalyst
     * models are declared with `timestamps: false`.
     */
    protected stampTimestamps(data: LiteralObject, operation: 'create' | 'update' | 'upsert'): void;
}
//# sourceMappingURL=drizzle-catalyst.repository.d.ts.map