import { AggregateBase, QueryStatement, CQMetadata, IRepository, LiteralObject, Pagination, TimestampValueObject, UuidValueObject } from '../../../domain';
export declare abstract class MockRepository<Aggregate extends AggregateBase> implements IRepository<Aggregate> {
    readonly repository: any;
    readonly aggregateName: string;
    collectionSource: Aggregate[];
    deletedAtInstance: TimestampValueObject;
    get collectionResponse(): any[];
    paginate({ queryStatement, constraint: _constraint, cQMetadata: _cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<Pagination<Aggregate>>;
    find({ queryStatement, constraint: _constraint, cQMetadata: _cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<Aggregate | null>;
    findById(id: UuidValueObject, { constraint: _constraint, cQMetadata: _cQMetadata, }?: {
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<Aggregate | null>;
    get({ queryStatement: _queryStatement, constraint: _constraint, cQMetadata: _cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<Aggregate[]>;
    getRaw({ rawSQL: _rawSQL, cQMetadata: _cQMetadata, }?: {
        rawSQL?: string;
        cQMetadata?: CQMetadata;
    }): Promise<Aggregate[]>;
    count({ queryStatement: _queryStatement, constraint: _constraint, cQMetadata: _cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<number>;
    max(column: string, { queryStatement: _queryStatement, constraint: _constraint, cQMetadata: _cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<number>;
    min(column: string, { queryStatement: _queryStatement, constraint: _constraint, cQMetadata: _cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<number>;
    sum(column: string, { queryStatement: _queryStatement, constraint: _constraint, cQMetadata: _cQMetadata, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<number>;
    create(aggregate: Aggregate, { createOptions: _createOptions, dataFactory: _dataFactory, finderQueryStatement: _finderQueryStatement, }?: {
        createOptions?: LiteralObject;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
        finderQueryStatement?: (aggregate: Aggregate) => QueryStatement;
    }): Promise<void>;
    insert(_aggregates: Aggregate[], { insertOptions: _insertOptions, dataFactory: _dataFactory, }?: {
        insertOptions?: LiteralObject;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    updateById(aggregate: Aggregate, { updateByIdOptions: _updateByIdOptions, constraint: _constraint, cQMetadata: _cQMetadata, dataFactory: _dataFactory, findArguments: _findArguments, }?: {
        updateByIdOptions?: LiteralObject;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
        findArguments?: LiteralObject;
    }): Promise<void>;
    update(_aggregate: Aggregate, { updateOptions, queryStatement, constraint: _constraint, cQMetadata: _cQMetadata, dataFactory: _dataFactory, }?: {
        updateOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    updateAndIncrement(_aggregate: Aggregate, { updateAndIncrementOptions, queryStatement, constraint: _constraint, cQMetadata: _cQMetadata, dataFactory: _dataFactory, }?: {
        updateAndIncrementOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    upsert(_aggregate: Aggregate, { upsertOptions: _upsertOptions, dataFactory: _dataFactory, }?: {
        upsertOptions?: LiteralObject;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    deleteById(id: UuidValueObject, { constraint: _constraint, cQMetadata: _cQMetadata, deleteOptions: _deleteOptions, }?: {
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        deleteOptions?: LiteralObject;
    }): Promise<void>;
    delete({ queryStatement, constraint: _constraint, cQMetadata: _cQMetadata, deleteOptions, }?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        deleteOptions?: LiteralObject;
    }): Promise<void>;
}
//# sourceMappingURL=mock.repository.d.ts.map