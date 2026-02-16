/* eslint-disable max-len */
import { LiteralObject, QueryStatement } from '@aurorajs.dev/core-common';
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import {
  AggregateBase,
  CQMetadata,
  IRepository,
  Pagination,
  TimestampValueObject,
  UuidValueObject,
} from '../../../domain';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const cleanDeep = require('clean-deep');

@Injectable()
export abstract class MockRepository<
  Aggregate extends AggregateBase,
> implements IRepository<Aggregate>
{
  public readonly repository: any;
  public readonly aggregateName!: string;
  public collectionSource!: Aggregate[];
  public deletedAtInstance!: TimestampValueObject;

  get collectionResponse(): any[] {
    // to match objects, the http output excludes undefined values
    return this.collectionSource.map((item) =>
      cleanDeep(item.toDTO(), {
        nullValues: false,
        emptyStrings: false,
        emptyObjects: false,
        emptyArrays: false,
      }),
    );
  }

  async paginate({
    queryStatement = {},
    constraint = {},
    cQMetadata = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
  } = {}): Promise<Pagination<Aggregate>> {
    const offset = queryStatement.offset ? queryStatement.offset : 0;
    const limit = queryStatement.limit
      ? queryStatement.limit
      : this.collectionSource.length;

    return {
      total: this.collectionSource.length,
      count: this.collectionSource.length,
      rows: this.collectionSource.slice(offset, limit),
    };
  }

  async find({
    queryStatement = {},
    constraint = {},
    cQMetadata = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
  } = {}): Promise<Aggregate | null> {
    const aggregate = this.collectionSource.find(
      (item) => item.id?.value === queryStatement.where.id,
    );

    return aggregate ?? null;
  }

  async findById(
    id: UuidValueObject,
    {
      constraint = {},
      cQMetadata = undefined,
    }: {
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
    } = {},
  ): Promise<Aggregate | null> {
    const aggregate = this.collectionSource.find(
      (item) => item?.id?.value === id.value,
    );

    if (!aggregate) return null;

    return aggregate;
  }

  async get({
    queryStatement = {},
    constraint = {},
    cQMetadata = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
  } = {}): Promise<Aggregate[]> {
    return this.collectionSource;
  }

  // done rawSQL statement
  async rawSQL({
    rawSQL = undefined,
    cQMetadata = undefined,
  }: {
    rawSQL?: string;
    cQMetadata?: CQMetadata;
  } = {}): Promise<Aggregate[]> {
    return this.collectionSource;
  }

  async count({
    queryStatement = {},
    constraint = {},
    cQMetadata = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
  } = {}): Promise<number> {
    return this.collectionSource.length;
  }

  async max(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      cQMetadata = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
    } = {},
  ): Promise<number> {
    return this.collectionSource.reduce(
      (max, item) =>
        (item as any)[column] > max ? (item as any)[column] : max,
      0,
    );
  }

  async min(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      cQMetadata = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
    } = {},
  ): Promise<number> {
    return this.collectionSource.reduce(
      (min, item) =>
        (item as any)[column] < min ? (item as any)[column] : min,
      0,
    );
  }

  async sum(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      cQMetadata = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
    } = {},
  ): Promise<number> {
    return this.collectionSource.reduce(
      (sum, item) => sum + (item as any)[column],
      0,
    );
  }

  // ******************
  // ** side effects **
  // ******************

  async create(
    aggregate: Aggregate,
    {
      createOptions = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
      // arguments to find object and check if object is duplicated
      finderQueryStatement = (aggregate: Aggregate) => ({
        where: { id: aggregate.id?.value },
      }),
    }: {
      createOptions?: LiteralObject;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
      finderQueryStatement?: (aggregate: Aggregate) => QueryStatement;
    } = {},
  ): Promise<void> {
    if (
      this.collectionSource.find(
        (item) => item.id?.value === aggregate.id?.value,
      )
    )
      throw new ConflictException(
        `Error to create ${this.aggregateName}, the id ${aggregate.id?.value} already exist in database`,
      );

    // create deletedAt null
    aggregate.deletedAt = this.deletedAtInstance;

    this.collectionSource.push(aggregate);
  }

  async insert(
    aggregates: Aggregate[],
    {
      insertOptions = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
    }: {
      insertOptions?: LiteralObject;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
    } = {},
  ): Promise<void> {
    /**/
  }

  async updateById(
    aggregate: Aggregate,
    {
      updateByIdOptions = undefined,
      constraint = {},
      cQMetadata = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
      // arguments to find object to update, with i18n we use langId and id relationship with parent entity
      findArguments = { id: aggregate.id?.value },
    }: {
      updateByIdOptions?: LiteralObject;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
      findArguments?: LiteralObject;
    } = {},
  ): Promise<void> {
    // check that aggregate exist
    await this.findById(aggregate.id!);

    this.collectionSource.map((item) => {
      if (item.id?.value === aggregate.id?.value) return aggregate;
      return item;
    });
  }

  async update(
    aggregate: Aggregate,
    {
      updateOptions = undefined,
      queryStatement = {},
      constraint = {},
      cQMetadata = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
    }: {
      updateOptions?: LiteralObject;
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
    } = {},
  ): Promise<void> {
    // check allRows variable to allow update all rows
    if (!queryStatement || !queryStatement.where || updateOptions?.allRows)
      throw new BadRequestException(
        'To update multiple records, you must define a where statement',
      );
  }

  async updateAndIncrement(
    aggregate: Aggregate,
    {
      updateAndIncrementOptions = undefined,
      queryStatement = {},
      constraint = {},
      cQMetadata = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
    }: {
      updateAndIncrementOptions?: LiteralObject;
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
    } = {},
  ): Promise<void> {
    // check allRows variable to allow increment all rows
    if (
      !queryStatement ||
      !queryStatement.where ||
      updateAndIncrementOptions?.allRows
    )
      throw new BadRequestException(
        'To update and increment multiple records, you must define a where statement',
      );
  }

  async upsert(
    aggregate: Aggregate,
    {
      upsertOptions = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
    }: {
      upsertOptions?: LiteralObject;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
    } = {},
  ): Promise<void> {
    /**/
  }

  async deleteById(
    id: UuidValueObject,
    {
      constraint = {},
      cQMetadata = undefined,
      deleteOptions = undefined,
    }: {
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      deleteOptions?: LiteralObject;
    } = {},
  ): Promise<void> {
    // check that aggregate exist
    await this.findById(id);

    this.collectionSource.filter((item) => item?.id?.value !== id.value);
  }

  async delete({
    queryStatement = {},
    constraint = {},
    cQMetadata = undefined,
    deleteOptions = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
    deleteOptions?: LiteralObject;
  } = {}): Promise<void> {
    // eslint-disable-next-line max-len
    if (
      !Array.isArray(queryStatement) ||
      queryStatement.length === 0 ||
      deleteOptions?.allRows
    )
      throw new BadRequestException(
        'To delete multiple records, you must define a query statement',
      );
  }
}
