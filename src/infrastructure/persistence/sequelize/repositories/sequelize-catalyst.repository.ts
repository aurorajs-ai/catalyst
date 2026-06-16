import { LiteralObject, Obj, QueryStatement } from '@aurorajs.dev/core-common';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { QueryTypes, UniqueConstraintError } from 'sequelize';
import { Model } from 'sequelize-typescript';
import { setSequelizeIncrementFunction } from '../..';
import { AuditingRunner, ICriteria, IRepository } from '../../../../domain/persistence';
import { Pagination } from '../../../../domain/shared';
import { HandlerMeta, HookResponse } from '../../../../domain/types';

export abstract class SequelizeCatalystRepository<
  ModelClass extends object,
  Aggregate extends Record<string, any> = Record<string, any>,
  CreateInput extends Record<string, any> = Aggregate,
  UpdateByIdInput extends Record<string, any> = Aggregate,
  UpdateInput extends Record<string, any> = Aggregate,
> implements IRepository {
  repository: any;
  criteria!: ICriteria;
  aggregateName!: string;
  auditingRunner!: AuditingRunner;

  async paginate({
    queryStatement = {},
    constraint = {},
    handlerMeta = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    handlerMeta?: HandlerMeta;
  } = {}): Promise<Pagination<Aggregate>> {
    // manage hook count paginate, merge timezone columns with handlerMeta to overwrite timezone columns, if are defined un handlerMeta
    // we clone constraint to break the reference and to be able to delete attributes later on
    const hookCountResponse = this.countStatementPaginateHook({ ...constraint }, handlerMeta);

    // remove attributes to count all records, otherwise we will get a SQL error
    delete hookCountResponse.queryStatement!.attributes;

    // get count total records from sql service library
    const total = await this.repository.count(
      // pass queryStatement and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      this.criteria.implements(hookCountResponse.queryStatement, hookCountResponse.handlerMeta),
      handlerMeta?.repositoryOptions,
    );

    // manage hook compose paginate, merge timezone columns with handlerMeta to overwrite timezone columns, if are defined un handlerMeta
    const hookComposeResponse = this.composeStatementPaginateHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
    );

    // get records
    const { count, rows } = await this.repository.findAndCountAll(
      // pass queryStatement and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      this.criteria.implements(hookComposeResponse.queryStatement, hookComposeResponse.handlerMeta),
      handlerMeta?.repositoryOptions,
    );

    return {
      total,
      count,
      rows,
    };
  }

  // hook when pagination count is done
  countStatementPaginateHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): HookResponse {
    return { queryStatement, handlerMeta };
  }

  // hook when compose pagination statement
  composeStatementPaginateHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): HookResponse {
    return { queryStatement, handlerMeta };
  }

  async find({
    queryStatement = {},
    constraint = {},
    handlerMeta = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    handlerMeta?: HandlerMeta;
  } = {}): Promise<Aggregate | null> {
    // manage hook, merge timezone columns with handlerMeta to overwrite timezone columns, if are defined un handlerMeta
    const hookResponse = this.composeStatementFindHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
    );

    const model = await this.repository.findOne(
      // pass queryStatement and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      this.criteria.implements(hookResponse.queryStatement, hookResponse.handlerMeta),
      handlerMeta?.repositoryOptions,
    );

    if (!model) return null;

    return model;
  }

  // hook when compose find statement
  composeStatementFindHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): HookResponse {
    return { queryStatement, handlerMeta };
  }

  async findById(
    id: string | undefined,
    {
      constraint = {},
      handlerMeta = undefined,
      findArguments = undefined,
    }: {
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      findArguments?: LiteralObject;
    } = {},
  ): Promise<Aggregate | null> {
    // manage hook, merge timezone columns with handlerMeta to overwrite timezone columns, if are defined un handlerMeta
    const hookResponse = this.composeStatementFindByIdHook(
      this.criteria.mergeQueryConstraintStatement(
        {
          where: id ? { id } : findArguments, // if id is a composite key, pass find arguments, example: { key1: value1, key2: value2, ...}
        },
        constraint,
      ),
      handlerMeta,
    );

    // value is already mapped
    const model = await this.repository.findOne(
      // pass queryStatement and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      this.criteria.implements(hookResponse.queryStatement, hookResponse.handlerMeta),
      handlerMeta?.repositoryOptions,
    );

    if (!model) return null;

    return model;
  }

  // hook when compose find by id statement
  composeStatementFindByIdHook(
    queryStatement: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): HookResponse {
    return { queryStatement, handlerMeta };
  }

  // get multiple records
  async get({
    queryStatement = {},
    constraint = {},
    handlerMeta = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    handlerMeta?: HandlerMeta;
  } = {}): Promise<Aggregate[]> {
    // manage hook, merge timezone columns with handlerMeta to overwrite timezone columns, if are defined un handlerMeta
    const hookResponse = this.composeStatementGetHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
    );

    const models = await this.repository.findAll(
      // pass queryStatement and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      this.criteria.implements(hookResponse.queryStatement, hookResponse.handlerMeta),
      handlerMeta?.repositoryOptions,
    );

    return models;
  }

  // hook when compose get statement
  composeStatementGetHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): HookResponse {
    return { queryStatement, handlerMeta };
  }

  // done getRaw statement
  async getRaw({
    rawSQL = undefined,
    handlerMeta = undefined,
  }: {
    rawSQL?: string;
    handlerMeta?: HandlerMeta;
  } = {}): Promise<Aggregate[]> {
    const models = await this.repository.sequelize.query(
      this.composeStatementGetRawHook(rawSQL!, handlerMeta),
      {
        ...handlerMeta?.repositoryOptions,
        type: QueryTypes.SELECT, // can't be overwrite this value, always will be SELECTs for raw sql
      },
    );

    return models;
  }

  // hook when raw sql is done
  composeStatementGetRawHook(rawSQL: string, _handlerMeta?: HandlerMeta): string {
    return rawSQL;
  }

  // count records
  async count({
    queryStatement = {},
    constraint = {},
    handlerMeta = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    handlerMeta?: HandlerMeta;
  } = {}): Promise<number> {
    // manage hook, merge timezone columns with handlerMeta to overwrite timezone columns, if are defined un handlerMeta
    const hookResponse = this.composeStatementCountHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
    );

    const nRecords = await this.repository.count(
      // pass queryStatement and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      this.criteria.implements(hookResponse.queryStatement, hookResponse.handlerMeta),
      handlerMeta?.repositoryOptions,
    );

    return nRecords;
  }

  // hook to add count
  composeStatementCountHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): HookResponse {
    return { queryStatement, handlerMeta };
  }

  // max records
  async max(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      handlerMeta = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
    } = {},
  ): Promise<number> {
    // manage hook, merge timezone columns with handlerMeta to overwrite timezone columns, if are defined un handlerMeta
    const hookResponse = this.composeStatementMaxHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
    );

    const nMaxRecord = await this.repository.max(
      column,
      // pass queryStatement and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      this.criteria.implements(hookResponse.queryStatement, hookResponse.handlerMeta),
      handlerMeta?.repositoryOptions,
    );

    return nMaxRecord;
  }

  // hook to add max
  composeStatementMaxHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): HookResponse {
    return { queryStatement, handlerMeta };
  }

  // min records
  async min(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      handlerMeta = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
    } = {},
  ): Promise<number> {
    // manage hook, merge timezone columns with handlerMeta to overwrite timezone columns, if are defined un handlerMeta
    const hookResponse = this.composeStatementMinHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
    );

    const nMinRecord = await this.repository.min(
      column,
      // pass queryStatement and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      this.criteria.implements(hookResponse.queryStatement, hookResponse.handlerMeta),
      handlerMeta?.repositoryOptions,
    );

    return nMinRecord;
  }

  // hook to add max
  composeStatementMinHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): HookResponse {
    return { queryStatement, handlerMeta };
  }

  // sum records
  async sum(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      handlerMeta = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
    } = {},
  ): Promise<number> {
    // manage hook, merge timezone columns with handlerMeta to overwrite timezone columns, if are defined un handlerMeta
    const hookResponse = this.composeStatementSumHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
    );

    const nMinRecord = await this.repository.sum(
      column,
      // pass queryStatement and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      this.criteria.implements(hookResponse.queryStatement, hookResponse.handlerMeta),
      handlerMeta?.repositoryOptions,
    );

    return nMinRecord;
  }

  // hook to add sum
  composeStatementSumHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): HookResponse {
    return { queryStatement, handlerMeta };
  }

  // ******************
  // ** side effects **
  // ******************

  async create(
    aggregate: CreateInput,
    {
      createOptions = undefined,
      dataFactory = (aggregate: CreateInput): LiteralObject => aggregate,
      // arguments to find object and check if object is duplicated
      finderQueryStatement = (aggregate: CreateInput) => ({
        where: { id: aggregate.id },
      }),
    }: {
      createOptions?: LiteralObject;
      dataFactory?: (aggregate: CreateInput) => LiteralObject;
      finderQueryStatement?: (aggregate: CreateInput) => QueryStatement;
    } = {},
  ): Promise<void> {
    // check if exist object in database, if allow save aggregate with the same uuid, update this aggregate in database instead of create it
    const modelInDB = await this.repository.findOne(finderQueryStatement(aggregate));

    if (modelInDB)
      throw new ConflictException(
        `Error to create ${this.aggregateName}, the id ${aggregate.id} already exist in database`,
      );

    try {
      // set auditingRunner to implement DI in model
      if (createOptions?.auditing) createOptions.auditing.auditingRunner = this.auditingRunner;

      const data = dataFactory(aggregate);
      this.stampTimestamps(data, 'create');

      const model = await this.repository.create(data, createOptions);

      await this.createdAggregateHook(aggregate, model, createOptions);
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        const item = error.errors?.[0];
        throw new ConflictException({
          statusCode: 409,
          error: 'Conflict',
          message: error.message,
          translation: 'Errors.UniqueConstraint',
          params: {
            field: item?.path,
            value: item?.value,
          },
        });
      }
      throw new ConflictException((error as Error).message);
    }
  }

  // hook called after create aggregate
  async createdAggregateHook(
    _aggregate: CreateInput,
    _model: Model<ModelClass>,
    _createOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async insert(
    aggregates: CreateInput[],
    {
      insertOptions = undefined,
      dataFactory = (aggregate: CreateInput): LiteralObject => aggregate,
    }: {
      insertOptions?: LiteralObject;
      dataFactory?: (aggregate: CreateInput) => LiteralObject;
    } = {},
  ): Promise<void> {
    /********
     *  user insertOptions to add properties like updateOnDuplicate
     *  {
     *      repositoryOptions: {
     *          updateOnDuplicate: [
     *              'name', // fields than can be updated
     *              ...
     *          ],
     *      },
     *  }
     */

    // set auditingRunner to implement DI in model
    if (insertOptions?.auditing) insertOptions.auditing.auditingRunner = this.auditingRunner;

    await this.repository.bulkCreate(
      aggregates.map((item) => {
        const data = dataFactory(item);
        this.stampTimestamps(data, 'create');
        return data;
      }),
      insertOptions,
    );

    await this.insertedAggregateHook(aggregates, insertOptions);
  }

  // hook called after insert aggregates
  async insertedAggregateHook(
    _aggregates: CreateInput[],
    _insertOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async updateById(
    aggregate: UpdateByIdInput,
    {
      updateByIdOptions = undefined,
      constraint = {},
      handlerMeta = undefined,
      dataFactory = (aggregate: UpdateByIdInput): LiteralObject => aggregate,
      // arguments to find object to update, with i18n we use langId and id relationship with parent entity
      findArguments = { id: aggregate.id },
    }: {
      updateByIdOptions?: LiteralObject;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      dataFactory?: (aggregate: UpdateByIdInput) => LiteralObject;
      findArguments?: LiteralObject;
    } = {},
  ): Promise<void> {
    // check that model exist
    const modelInDB = await this.repository.findOne(
      // pass constraint and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      this.criteria.implements(
        this.criteria.mergeQueryConstraintStatement(
          {
            where: findArguments,
          },
          constraint,
        ),
        handlerMeta,
      ),
    );

    if (!modelInDB) throw new NotFoundException(`${this.aggregateName} not found`);

    // clean undefined fields, to avoid update undefined fields
    const payload = Obj.removeUndefined(dataFactory(aggregate));
    this.stampTimestamps(payload, 'update');

    // set auditingRunner to implement DI in model
    if (updateByIdOptions?.auditing)
      updateByIdOptions.auditing.auditingRunner = this.auditingRunner;

    try {
      const model = await modelInDB.update(payload, updateByIdOptions);

      await this.updatedByIdAggregateHook(aggregate, model, updateByIdOptions);
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        const item = error.errors?.[0];
        throw new ConflictException({
          statusCode: 409,
          error: 'Conflict',
          message: error.message,
          translation: 'Errors.UniqueConstraint',
          params: {
            field: item?.path,
            value: item?.value,
          },
        });
      }
      throw error;
    }
  }

  // hook called after update by id aggregate
  async updatedByIdAggregateHook(
    _aggregate: UpdateByIdInput,
    _model: Model<ModelClass>,
    _updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async update(
    aggregate: UpdateInput,
    {
      updateOptions = undefined,
      queryStatement = {},
      constraint = {},
      handlerMeta = undefined,
      dataFactory = (aggregate: UpdateInput): LiteralObject => aggregate,
    }: {
      updateOptions?: LiteralObject;
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      dataFactory?: (aggregate: UpdateInput) => LiteralObject;
    } = {},
  ): Promise<void> {
    // check allRows variable to allow update all rows
    if (!queryStatement || !queryStatement.where || updateOptions?.allRows)
      throw new BadRequestException(
        'To increment multiple records, you must define a where statement else use allRows: true, property in updateOptions',
      );

    // clean undefined fields, to avoid update undefined fields
    const payload = Obj.removeUndefined(dataFactory(aggregate));
    this.stampTimestamps(payload, 'update');

    // set auditingRunner to implement DI in model
    if (updateOptions?.auditing) updateOptions.auditing.auditingRunner = this.auditingRunner;

    // execute update statement
    const model = await this.repository.update(
      payload,
      // pass query, constraint and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      {
        ...this.criteria.implements(
          this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
          handlerMeta,
        ),
        ...updateOptions,
      },
    );

    await this.updatedAggregateHook(aggregate, model, updateOptions);
  }

  // hook called after update by id aggregate
  async updatedAggregateHook(
    _aggregate: UpdateInput,
    _model: Model<ModelClass>,
    _updateOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async updateAndIncrement(
    aggregate: UpdateInput,
    {
      updateAndIncrementOptions = undefined,
      queryStatement = {},
      constraint = {},
      handlerMeta = undefined,
      dataFactory = (aggregate: UpdateInput): LiteralObject => aggregate,
    }: {
      updateAndIncrementOptions?: LiteralObject;
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      dataFactory?: (aggregate: UpdateInput) => LiteralObject;
    } = {},
  ): Promise<void> {
    // check allRows variable to allow update all rows
    if (!queryStatement || !queryStatement.where || updateAndIncrementOptions?.allRows)
      throw new BadRequestException(
        'To update and increment multiple records, you must define a where statement else use allRows: true, property in updateAndIncrementOptions',
      );

    // clean undefined fields, to avoid update undefined fields
    const payload = Obj.removeUndefined(dataFactory(aggregate));
    this.stampTimestamps(payload, 'update');

    // set auditingRunner to implement DI in model
    if (updateAndIncrementOptions?.auditing)
      updateAndIncrementOptions.auditing.auditingRunner = this.auditingRunner;

    // execute update statement
    const model = await this.repository.update(
      setSequelizeIncrementFunction(payload),
      // pass query, constraint and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      {
        ...this.criteria.implements(
          this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
          handlerMeta,
        ),
        ...updateAndIncrementOptions,
      },
    );

    await this.updateAndIncrementAggregateHook(aggregate, model, updateAndIncrementOptions);
  }

  // hook called after increment aggregate
  async updateAndIncrementAggregateHook(
    _aggregate: UpdateInput,
    _model: Model<ModelClass>,
    _updateAndIncrementOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async upsert(
    aggregate: CreateInput,
    {
      upsertOptions = undefined,
      dataFactory = (aggregate: CreateInput): LiteralObject => aggregate,
    }: {
      upsertOptions?: LiteralObject;
      dataFactory?: (aggregate: CreateInput) => LiteralObject;
    } = {},
  ): Promise<void> {
    // set auditingRunner to implement DI in model
    if (upsertOptions?.auditing) upsertOptions.auditing.auditingRunner = this.auditingRunner;

    const data = dataFactory(aggregate);
    this.stampTimestamps(data, 'upsert');

    // execute upsert statement
    await this.repository.upsert(data, upsertOptions);

    await this.upsertedAggregateHook(aggregate, upsertOptions);
  }

  // hook called after upsert aggregates
  async upsertedAggregateHook(
    _aggregates: CreateInput,
    _upsertOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async deleteById(
    id: string | undefined,
    {
      deleteOptions = undefined,
      constraint = {},
      handlerMeta = undefined,
      findArguments = undefined,
    }: {
      deleteOptions?: LiteralObject;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      findArguments?: LiteralObject;
    } = {},
  ): Promise<void> {
    // check that aggregate exist
    const model = await this.repository.findOne(
      // pass constraint and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      this.criteria.implements(
        this.criteria.mergeQueryConstraintStatement(
          {
            where: id ? { id } : findArguments, // if id is a composite key, pass find arguments, example: { key1: value1, key2: value2, ...}
          },
          constraint,
        ),
        handlerMeta,
      ),
    );

    if (!model) throw new NotFoundException(`${this.aggregateName} not found`);

    // set auditingRunner to implement DI in model
    if (deleteOptions?.auditing) deleteOptions.auditing.auditingRunner = this.auditingRunner;

    await model.destroy(deleteOptions);
  }

  async delete({
    deleteOptions = undefined,
    queryStatement = {},
    constraint = {},
    handlerMeta = undefined,
  }: {
    deleteOptions?: LiteralObject;
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    handlerMeta?: HandlerMeta;
  } = {}): Promise<void> {
    // check allRows variable to allow delete all rows
    if (!queryStatement || !queryStatement.where || deleteOptions?.allRows)
      throw new BadRequestException(
        'To delete multiple records, you must define a where statement',
      );

    // set auditingRunner to implement DI in model
    if (deleteOptions?.auditing) deleteOptions.auditing.auditingRunner = this.auditingRunner;

    // check that aggregate exist
    await this.repository.destroy(
      // pass query, constraint and handlerMeta to criteria, where will use handlerMeta for manage dates or other data
      {
        ...this.criteria.implements(
          this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
          handlerMeta,
        ),
        ...deleteOptions,
      },
    );
  }

  /**
   * Stamps createdAt/updatedAt timestamps on the data object
   * only if the model defines those columns.
   */
  private stampTimestamps(data: LiteralObject, operation: 'create' | 'update' | 'upsert'): void {
    const attributes = this.repository.getAttributes();
    const now = new Date().toISOString();

    if ('createdAt' in attributes && (operation === 'create' || operation === 'upsert')) {
      // on upsert, only set createdAt if not already provided — avoids overwriting on update path
      if (operation === 'create' || !data.createdAt) {
        data.createdAt = now;
      }
    }

    if ('updatedAt' in attributes) {
      data.updatedAt = now;
    }
  }
}
