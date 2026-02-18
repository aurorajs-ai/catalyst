import { Obj } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';
import { AggregateBase } from '../../../domain/shared/aggregate-base';
import { TimestampValueObject } from '../../../domain/value-objects/timestamp.value-object';

@Injectable()
export abstract class MockSeeder<Aggregate extends AggregateBase> {
  aggregateName!: string;
  collectionSource!: Aggregate[];
  deletedAtInstance!: TimestampValueObject;

  get collectionResponse(): any[] {
    return this.collectionSource.map((item) =>
      Obj.removeUndefined(item.toDTO()),
    );
  }
}
