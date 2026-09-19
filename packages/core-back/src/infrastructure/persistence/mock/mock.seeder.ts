import { Injectable } from '@nestjs/common';
import { AggregateBase, Obj, TimestampValueObject } from '../../../domain/index.js';

@Injectable()
export abstract class MockSeeder<Aggregate extends AggregateBase> {
  aggregateName!: string;
  collectionSource!: Aggregate[];
  deletedAtInstance!: TimestampValueObject;

  get collectionResponse(): any[] {
    return this.collectionSource.map((item) => Obj.removeUndefined(item.toDTO()));
  }
}
