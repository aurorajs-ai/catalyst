import { AggregateBase, TimestampValueObject } from '../../../domain';
export declare abstract class MockSeeder<Aggregate extends AggregateBase> {
    aggregateName: string;
    collectionSource: Aggregate[];
    deletedAtInstance: TimestampValueObject;
    get collectionResponse(): any[];
}
//# sourceMappingURL=mock.seeder.d.ts.map