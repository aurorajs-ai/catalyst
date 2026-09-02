import { IRepository, QueryStatement } from '../../../../domain/persistence';
import { AggregateBase, IMapper, Pagination } from '../../../../domain/shared';
import { AuditingSideEffectEvent, CQMetadata, HookResponse, LiteralObject } from '../../../../domain/types';
import { UuidValueObject } from '../../../../domain/value-objects';
import { MaskedPropertyQueryExemption } from '../../../../modules/type-handlers/masked-properties/masked-property-exemption';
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
    paginate({ queryStatement, constraint, cQMetadata, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<Pagination<Aggregate>>;
    countStatementPaginateHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    composeStatementPaginateHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    find({ queryStatement, constraint, cQMetadata, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<Aggregate | null>;
    composeStatementFindHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    findById(id: UuidValueObject | string | undefined, { constraint, cQMetadata, findArguments, exemption, }?: {
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        findArguments?: LiteralObject;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<Aggregate | null>;
    composeStatementFindByIdHook(queryStatement: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    get({ queryStatement, constraint, cQMetadata, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<Aggregate[]>;
    composeStatementGetHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    count({ queryStatement, constraint, cQMetadata, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<number>;
    composeStatementCountHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    max(column: string, { queryStatement, constraint, cQMetadata, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<number>;
    composeStatementMaxHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    min(column: string, { queryStatement, constraint, cQMetadata, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<number>;
    composeStatementMinHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    sum(column: string, { queryStatement, constraint, cQMetadata, exemption, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<number>;
    composeStatementSumHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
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
    composeStatementUpdateByIdHook(queryStatement: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    composeStatementUpdateHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    composeStatementDeleteHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    composeStatementDeleteByIdHook(queryStatement: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
    composeStatementUpdateAndIncrementHook(queryStatement?: QueryStatement, cQMetadata?: CQMetadata, exemption?: MaskedPropertyQueryExemption): HookResponse;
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
    updateById(aggregate: Aggregate, { updateByIdOptions, constraint, cQMetadata, dataFactory, findArguments, exemption, }?: {
        updateByIdOptions?: LiteralObject;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
        findArguments?: LiteralObject;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<void>;
    updatedByIdAggregateHook(_aggregate: Aggregate, _model: LiteralObject, _updateByIdOptions?: LiteralObject): Promise<void>;
    update(aggregate: Aggregate, { updateOptions, queryStatement, constraint, cQMetadata, dataFactory, exemption, }?: {
        updateOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<void>;
    updatedAggregateHook(_aggregate: Aggregate, _models: LiteralObject[], _updateOptions?: LiteralObject): Promise<void>;
    updateAndIncrement(aggregate: Aggregate, { updateAndIncrementOptions, queryStatement, constraint, cQMetadata, dataFactory, exemption, }?: {
        updateAndIncrementOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<void>;
    updateAndIncrementAggregateHook(_aggregate: Aggregate, _models: LiteralObject[], _updateAndIncrementOptions?: LiteralObject): Promise<void>;
    upsert(aggregate: Aggregate, { upsertOptions, dataFactory, }?: {
        upsertOptions?: LiteralObject;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    upsertedAggregateHook(_aggregates: Aggregate, _upsertOptions?: LiteralObject): Promise<void>;
    deleteById(id: UuidValueObject | string | undefined, { deleteOptions, constraint, cQMetadata, findArguments, exemption, }?: {
        deleteOptions?: LiteralObject;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        findArguments?: LiteralObject;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<void>;
    delete({ deleteOptions, queryStatement, constraint, cQMetadata, exemption, }?: {
        deleteOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        exemption?: MaskedPropertyQueryExemption;
    }): Promise<void>;
    protected registerAudit(event: AuditingSideEffectEvent, options: LiteralObject | undefined, data: LiteralObject | LiteralObject[], previousData?: LiteralObject | LiteralObject[]): void;
    protected registerBulkUpdateAudit(options: LiteralObject | undefined, models: LiteralObject[], previousModels: LiteralObject[]): void;
}
//# sourceMappingURL=drizzle.repository.d.ts.map