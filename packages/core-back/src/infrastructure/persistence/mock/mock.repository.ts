// Mock implementations deliberately match the async `IRepository` interface even when
// no `await` is needed inside the body.
/* eslint-disable @typescript-eslint/require-await */
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import {
  AggregateBase,
  QueryStatement,
  WhereLeaf,
  CQMetadata,
  IRepository,
  LiteralObject,
  Obj,
  Pagination,
  TimestampValueObject,
  UuidValueObject,
} from '../../../domain/index.js';

@Injectable()
export abstract class MockRepository<
  Aggregate extends AggregateBase,
> implements IRepository<Aggregate> {
  public readonly repository: any;
  public readonly aggregateName!: string;
  public collectionSource!: Aggregate[];
  public deletedAtInstance!: TimestampValueObject;

  get collectionResponse(): any[] {
    // to match objects, the http output excludes undefined values
    return this.collectionSource.map((item) => Obj.removeUndefined(item.toDTO()));
  }

  async paginate({
    queryStatement = {},
    constraint: _constraint = {},
    cQMetadata: _cQMetadata = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
  } = {}): Promise<Pagination<Aggregate>> {
    const offset = queryStatement.offset ? queryStatement.offset : 0;
    const limit = queryStatement.limit ? queryStatement.limit : this.collectionSource.length;

    return {
      total: this.collectionSource.length,
      count: this.collectionSource.length,
      rows: this.collectionSource.slice(offset, limit),
    };
  }

  async find({
    queryStatement = {},
    constraint: _constraint = {},
    cQMetadata: _cQMetadata = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
  } = {}): Promise<Aggregate | null> {
    // F5 D1: the DSL `where` is leaf-operator-shaped (`{ id: { eq: value } }`),
    // not the legacy Sequelize flat `{ id: value }` — read the `eq` leaf. Cast
    // to the field-where variant (`where` is also possibly the AND/OR/NOT
    // logical shape, which this mock does not need to support).
    const idFilter = (queryStatement.where as Record<string, WhereLeaf> | undefined)?.id;
    const aggregate = this.collectionSource.find((item) => item.id?.value === idFilter?.eq);

    return aggregate ?? null;
  }

  async findById(
    id: UuidValueObject,
    {
      constraint: _constraint = {},
      cQMetadata: _cQMetadata = undefined,
    }: {
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
    } = {},
  ): Promise<Aggregate | null> {
    const aggregate = this.collectionSource.find((item) => item?.id?.value === id.value);

    if (!aggregate) return null;

    return aggregate;
  }

  async get({
    queryStatement: _queryStatement = {},
    constraint: _constraint = {},
    cQMetadata: _cQMetadata = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
  } = {}): Promise<Aggregate[]> {
    return this.collectionSource;
  }

  // done getRaw statement
  async getRaw({
    rawSQL: _rawSQL = undefined,
    cQMetadata: _cQMetadata = undefined,
  }: {
    rawSQL?: string;
    cQMetadata?: CQMetadata;
  } = {}): Promise<Aggregate[]> {
    return this.collectionSource;
  }

  async count({
    queryStatement: _queryStatement = {},
    constraint: _constraint = {},
    cQMetadata: _cQMetadata = undefined,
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
      queryStatement: _queryStatement = {},
      constraint: _constraint = {},
      cQMetadata: _cQMetadata = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
    } = {},
  ): Promise<number> {
    return this.collectionSource.reduce(
      (max, item) => ((item as any)[column] > max ? (item as any)[column] : max),
      0,
    );
  }

  async min(
    column: string,
    {
      queryStatement: _queryStatement = {},
      constraint: _constraint = {},
      cQMetadata: _cQMetadata = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
    } = {},
  ): Promise<number> {
    return this.collectionSource.reduce(
      (min, item) => ((item as any)[column] < min ? (item as any)[column] : min),
      0,
    );
  }

  async sum(
    column: string,
    {
      queryStatement: _queryStatement = {},
      constraint: _constraint = {},
      cQMetadata: _cQMetadata = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
    } = {},
  ): Promise<number> {
    return this.collectionSource.reduce((sum, item) => sum + (item as any)[column], 0);
  }

  // ******************
  // ** side effects **
  // ******************

  async create(
    aggregate: Aggregate,
    {
      createOptions: _createOptions = undefined,
      dataFactory: _dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
      // arguments to find object and check if object is duplicated
      finderQueryStatement: _finderQueryStatement = (aggregate: Aggregate) => ({
        where: { id: { eq: aggregate.id?.value } },
      }),
    }: {
      createOptions?: LiteralObject;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
      finderQueryStatement?: (aggregate: Aggregate) => QueryStatement;
    } = {},
  ): Promise<void> {
    if (this.collectionSource.find((item) => item.id?.value === aggregate.id?.value))
      throw new ConflictException(
        `Error to create ${this.aggregateName}, the id ${aggregate.id?.value} already exist in database`,
      );

    // create deletedAt null
    aggregate.deletedAt = this.deletedAtInstance;

    this.collectionSource.push(aggregate);
  }

  async insert(
    _aggregates: Aggregate[],
    {
      insertOptions: _insertOptions = undefined,
      dataFactory: _dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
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
      updateByIdOptions: _updateByIdOptions = undefined,
      constraint: _constraint = {},
      cQMetadata: _cQMetadata = undefined,
      dataFactory: _dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
      // arguments to find object to update, with i18n we use langId and id relationship with parent entity
      findArguments: _findArguments = { id: aggregate.id?.value },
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
    _aggregate: Aggregate,
    {
      updateOptions = undefined,
      queryStatement = {},
      constraint: _constraint = {},
      cQMetadata: _cQMetadata = undefined,
      dataFactory: _dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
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
    _aggregate: Aggregate,
    {
      updateAndIncrementOptions = undefined,
      queryStatement = {},
      constraint: _constraint = {},
      cQMetadata: _cQMetadata = undefined,
      dataFactory: _dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
    }: {
      updateAndIncrementOptions?: LiteralObject;
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
    } = {},
  ): Promise<void> {
    // check allRows variable to allow increment all rows
    if (!queryStatement || !queryStatement.where || updateAndIncrementOptions?.allRows)
      throw new BadRequestException(
        'To update and increment multiple records, you must define a where statement',
      );
  }

  async upsert(
    _aggregate: Aggregate,
    {
      upsertOptions: _upsertOptions = undefined,
      dataFactory: _dataFactory = (aggregate: Aggregate) => aggregate.toDTO(),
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
      constraint: _constraint = {},
      cQMetadata: _cQMetadata = undefined,
      deleteOptions: _deleteOptions = undefined,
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
    constraint: _constraint = {},
    cQMetadata: _cQMetadata = undefined,
    deleteOptions = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
    deleteOptions?: LiteralObject;
  } = {}): Promise<void> {
    if (!Array.isArray(queryStatement) || queryStatement.length === 0 || deleteOptions?.allRows)
      throw new BadRequestException(
        'To delete multiple records, you must define a query statement',
      );
  }
}
