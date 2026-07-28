import { Pagination } from '../shared';
import { CQMetadata, LiteralObject } from '../types';
import { UuidValueObject } from '../value-objects';
import { QueryStatement } from './query-dsl';
export interface IRepository<Aggregate = LiteralObject> {
    repository: any;
    paginate(options?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<Pagination<Aggregate>>;
    find(options?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<Aggregate | null>;
    findById(id: UuidValueObject | string | undefined, options?: {
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        findArguments?: LiteralObject;
    }): Promise<Aggregate | null>;
    get(options?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<Aggregate[]>;
    rawSQL?(options?: {
        rawSQL?: string;
        cQMetadata?: CQMetadata;
    }): Promise<Aggregate[]>;
    count(options?: {
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<number>;
    create(item: Aggregate, options?: {
        createOptions?: LiteralObject;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
        finderQueryStatement: (aggregate: Aggregate) => QueryStatement;
    }): Promise<void>;
    insert(items: Aggregate[], options?: {
        insertOptions?: LiteralObject;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    updateById(item: Aggregate, options?: {
        updateByIdOptions?: LiteralObject;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
        findArguments?: LiteralObject;
    }): Promise<void>;
    update(item: Aggregate, options?: {
        updateOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    updateAndIncrement(item: Aggregate, options?: {
        updateAndIncrementOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    upsert(item: Aggregate, options?: {
        upsertOptions?: LiteralObject;
        dataFactory?: (aggregate: Aggregate) => LiteralObject;
    }): Promise<void>;
    deleteById(id: UuidValueObject | string | undefined, options?: {
        deleteOptions?: LiteralObject;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
        findArguments?: LiteralObject;
    }): Promise<void>;
    delete(options?: {
        deleteOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        cQMetadata?: CQMetadata;
    }): Promise<void>;
}
//# sourceMappingURL=repository.d.ts.map