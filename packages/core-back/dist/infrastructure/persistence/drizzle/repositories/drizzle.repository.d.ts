import { QueryStatement, IRepository } from '../../../../domain/persistence';
import { AggregateBase, IMapper, Pagination } from '../../../../domain/shared';
import { AuditingSideEffectEvent, CQMetadata, HookResponse, LiteralObject } from '../../../../domain/types';
import { UuidValueObject } from '../../../../domain/value-objects';
import { DrizzleRepositoryBase } from './drizzle-base.repository';
/**
 * Drizzle successor of `SequelizeRepository`: the aggregate-flavored base
 * repository (CQMetadata + mapper) implementing the `IRepository` port
 * unchanged behind the same abstractions (HR-PORTS-001 COMPLY). Reads run
 * through RQB v2 (`db.query`) with the core-builder fallback; writes use
 * explicit `.returning()`; the Drizzle `tx` handle threads through
 * `repositoryOptions.transaction`.
 */
export declare abstract class DrizzleRepository<ModelClass extends object, Aggregate extends AggregateBase> extends DrizzleRepositoryBase implements IRepository<Aggregate> {
    mapper: IMapper;
    paginate({ queryStatement, constraint, cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<Pagination<Aggregate>>;
    countStatementPaginateHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): HookResponse;
    composeStatementPaginateHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): HookResponse;
    find({ queryStatement, constraint, cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<Aggregate | null>;
    composeStatementFindHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): HookResponse;
    findById(id: UuidValueObject | string | undefined, { constraint, cQMetadata, findArguments, }?: {
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        findArguments?: LiteralObject;
    }): Promise<Aggregate | null>;
    composeStatementFindByIdHook(queryStatement: QueryStatement, cQMetadata?: CQMetadata): HookResponse;
    get({ queryStatement, constraint, cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<Aggregate[]>;
    composeStatementGetHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): HookResponse;
    count({ queryStatement, constraint, cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<number>;
    composeStatementCountHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): HookResponse;
    max(column: string, { queryStatement, constraint, cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<number>;
    composeStatementMaxHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): HookResponse;
    min(column: string, { queryStatement, constraint, cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<number>;
    composeStatementMinHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): HookResponse;
    sum(column: string, { queryStatement, constraint, cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<number>;
    composeStatementSumHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): HookResponse;
    create(aggregate: Aggregate, { createOptions, dataFactory, finderQueryStatement, }?: {
        createOptions?: LiteralObject;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
        finderQueryStatement?: (aggregate: Aggregate) => QueryStatement;
    }): Promise<void>;
    createdAggregateHook(_aggregate: Aggregate, _model: LiteralObject, _createOptions?: LiteralObject): Promise<void>;
    insert(aggregates: Aggregate[], { insertOptions, dataFactory, }?: {
        insertOptions?: LiteralObject;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    insertedAggregateHook(_aggregates: Aggregate[], _insertOptions?: LiteralObject): Promise<void>;
    updateById(aggregate: Aggregate, { updateByIdOptions, constraint, cQMetadata, dataFactory, findArguments, }?: {
        updateByIdOptions?: LiteralObject;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
        findArguments?: LiteralObject;
    }): Promise<void>;
    updatedByIdAggregateHook(_aggregate: Aggregate, _model: LiteralObject, _updateByIdOptions?: LiteralObject): Promise<void>;
    update(aggregate: Aggregate, { updateOptions, queryStatement, constraint, cQMetadata, dataFactory, }?: {
        updateOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    updatedAggregateHook(_aggregate: Aggregate, _models: LiteralObject[], _updateOptions?: LiteralObject): Promise<void>;
    updateAndIncrement(aggregate: Aggregate, { updateAndIncrementOptions, queryStatement, constraint, cQMetadata, dataFactory, }?: {
        updateAndIncrementOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    updateAndIncrementAggregateHook(_aggregate: Aggregate, _models: LiteralObject[], _updateAndIncrementOptions?: LiteralObject): Promise<void>;
    upsert(aggregate: Aggregate, { upsertOptions, dataFactory, }?: {
        upsertOptions?: LiteralObject;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    upsertedAggregateHook(_aggregates: Aggregate, _upsertOptions?: LiteralObject): Promise<void>;
    deleteById(id: UuidValueObject | string | undefined, { deleteOptions, constraint, cQMetadata, findArguments, }?: {
        deleteOptions?: LiteralObject;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        findArguments?: LiteralObject;
    }): Promise<void>;
    delete({ deleteOptions, queryStatement, constraint, cQMetadata, }?: {
        deleteOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<void>;
    protected registerAudit(event: AuditingSideEffectEvent, options: LiteralObject | undefined, data: LiteralObject | LiteralObject[], previousData?: LiteralObject | LiteralObject[]): void;
    protected registerBulkUpdateAudit(options: LiteralObject | undefined, models: LiteralObject[], previousModels: LiteralObject[]): void;
}
//# sourceMappingURL=drizzle.repository.d.ts.map