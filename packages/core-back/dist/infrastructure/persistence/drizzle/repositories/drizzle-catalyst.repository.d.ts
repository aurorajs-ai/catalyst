import { QueryStatement, IRepository } from '../../../../domain/persistence';
import { Pagination } from '../../../../domain/shared';
import { AuditingSideEffectEvent, HandlerMeta, HookResponse, LiteralObject } from '../../../../domain/types';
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
    paginate({ queryStatement, constraint, handlerMeta, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
    }): Promise<Pagination<Aggregate>>;
    countStatementPaginateHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta): HookResponse;
    composeStatementPaginateHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta): HookResponse;
    find({ queryStatement, constraint, handlerMeta, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
    }): Promise<Aggregate | null>;
    composeStatementFindHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta): HookResponse;
    findById(id: string | undefined, { constraint, handlerMeta, findArguments, }?: {
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        findArguments?: LiteralObject;
    }): Promise<Aggregate | null>;
    composeStatementFindByIdHook(queryStatement: QueryStatement, handlerMeta?: HandlerMeta): HookResponse;
    get({ queryStatement, constraint, handlerMeta, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
    }): Promise<Aggregate[]>;
    composeStatementGetHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta): HookResponse;
    count({ queryStatement, constraint, handlerMeta, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
    }): Promise<number>;
    composeStatementCountHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta): HookResponse;
    max(column: string, { queryStatement, constraint, handlerMeta, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
    }): Promise<number>;
    composeStatementMaxHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta): HookResponse;
    min(column: string, { queryStatement, constraint, handlerMeta, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
    }): Promise<number>;
    composeStatementMinHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta): HookResponse;
    sum(column: string, { queryStatement, constraint, handlerMeta, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
    }): Promise<number>;
    composeStatementSumHook(queryStatement?: QueryStatement, handlerMeta?: HandlerMeta): HookResponse;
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
    updateById(aggregate: UpdateByIdInput, { updateByIdOptions, constraint, handlerMeta, dataFactory, findArguments, }?: {
        updateByIdOptions?: LiteralObject;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        dataFactory?: (aggregate: UpdateByIdInput) => LiteralObject;
        findArguments?: LiteralObject;
    }): Promise<void>;
    updatedByIdAggregateHook(_aggregate: UpdateByIdInput, _model: ModelClass, _updateByIdOptions?: LiteralObject): Promise<void>;
    update(aggregate: UpdateInput, { updateOptions, queryStatement, constraint, handlerMeta, dataFactory, }?: {
        updateOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        dataFactory?: (aggregate: UpdateInput) => LiteralObject;
    }): Promise<void>;
    updatedAggregateHook(_aggregate: UpdateInput, _models: LiteralObject[], _updateOptions?: LiteralObject): Promise<void>;
    updateAndIncrement(aggregate: UpdateInput, { updateAndIncrementOptions, queryStatement, constraint, handlerMeta, dataFactory, }?: {
        updateAndIncrementOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        dataFactory?: (aggregate: UpdateInput) => LiteralObject;
    }): Promise<void>;
    updateAndIncrementAggregateHook(_aggregate: UpdateInput, _models: LiteralObject[], _updateAndIncrementOptions?: LiteralObject): Promise<void>;
    upsert(aggregate: CreateInput, { upsertOptions, dataFactory, }?: {
        upsertOptions?: LiteralObject;
        dataFactory?: (aggregate: CreateInput) => LiteralObject;
    }): Promise<void>;
    upsertedAggregateHook(_aggregates: CreateInput, _upsertOptions?: LiteralObject): Promise<void>;
    deleteById(id: string | undefined, { deleteOptions, constraint, handlerMeta, findArguments, }?: {
        deleteOptions?: LiteralObject;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        findArguments?: LiteralObject;
    }): Promise<void>;
    delete({ deleteOptions, queryStatement, constraint, handlerMeta, }?: {
        deleteOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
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