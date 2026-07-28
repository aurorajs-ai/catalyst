import { CQMetadata, LiteralObject } from '../types';
import { AggregateBase } from './aggregate-base';
export interface IMapper<T extends AggregateBase = AggregateBase, R = LiteralObject> {
    mapModelToAggregate(object: LiteralObject, cQMetadata?: CQMetadata): T;
    mapModelsToAggregates(objects: LiteralObject[], cQMetadata?: CQMetadata): T[];
    mapAggregateToResponse(aggregate: T): R;
    mapAggregatesToResponses(aggregates: T[]): R[];
}
//# sourceMappingURL=mapper.d.ts.map