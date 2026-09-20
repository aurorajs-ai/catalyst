import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
// lodash has no named ESM exports — default import + property access (packages/core-back/CLAUDE.md).
import lodash from 'lodash';
import { IRepository, QueryStatement } from '../../../../domain/persistence/index.js';
import { Obj, Pagination } from '../../../../domain/shared/index.js';
import {
  AuditingSideEffectEvent,
  HandlerMeta,
  HookResponse,
  LiteralObject,
} from '../../../../domain/types/index.js';
// Deep import — see the note on the same import in drizzle-base.repository.ts (design D3).
import { MaskedPropertyQueryExemption } from '../../../../modules/type-handlers/masked-properties/masked-property-exemption.js';
import { DrizzleAuditingAgent } from '../drizzle-auditing-agent.js';
import { setDrizzleIncrementFunction } from '../functions/set-drizzle-increment.function.js';
import { DrizzleRepositoryBase } from './drizzle-base.repository.js';

/**
 * Drizzle successor of `SequelizeCatalystRepository`: the plain-row flavored
 * repository (HandlerMeta, no mapper, five generics for masked-field inputs).
 * Because catalyst models are declared with `timestamps: false` — and Drizzle
 * never auto-stamps anything — it hand-stamps `createdAt`/`updatedAt` on
 * every write when the table declares those columns, preserving the Sequelize
 * catalyst behavior.
 */
export abstract class DrizzleCatalystRepository<
  ModelClass extends object,
  Aggregate extends Record<string, any> = Record<string, any>,
  CreateInput extends Record<string, any> = Aggregate,
  UpdateByIdInput extends Record<string, any> = Aggregate,
  UpdateInput extends Record<string, any> = Aggregate,
>
  extends DrizzleRepositoryBase
  implements IRepository
{
  async paginate({
    queryStatement = {},
    constraint = {},
    handlerMeta = undefined,
    exemption = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    handlerMeta?: HandlerMeta;
    exemption?: MaskedPropertyQueryExemption;
  } = {}): Promise<Pagination<Aggregate>> {
    // total: records in the constraint scope only (parity with findAndCountAll's outer count)
    const hookCountResponse = this.countStatementPaginateHook(
      { ...constraint },
      handlerMeta,
      exemption,
    );
    const total = await this.executeCount(hookCountResponse.queryStatement, handlerMeta);

    const hookComposeResponse = this.composeStatementPaginateHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
      exemption,
    );

    // count: records matching the merged query (before limit/offset)
    const count = await this.executeCount(hookComposeResponse.queryStatement, handlerMeta);
    const rows = await this.executeFindMany(hookComposeResponse.queryStatement, handlerMeta);

    return {
      total,
      count,
      rows: rows as Aggregate[],
    };
  }

  // hook when pagination count is done
  countStatementPaginateHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  // hook when compose pagination statement
  composeStatementPaginateHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  async find({
    queryStatement = {},
    constraint = {},
    handlerMeta = undefined,
    exemption = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    handlerMeta?: HandlerMeta;
    exemption?: MaskedPropertyQueryExemption;
  } = {}): Promise<Aggregate | null> {
    const hookResponse = this.composeStatementFindHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
      exemption,
    );

    const model = await this.executeFindFirst(hookResponse.queryStatement, handlerMeta);

    if (!model) return null;

    return model as Aggregate;
  }

  // hook when compose find statement
  composeStatementFindHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  async findById(
    id: string | undefined,
    {
      constraint = {},
      handlerMeta = undefined,
      findArguments = undefined,
      exemption = undefined,
    }: {
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      findArguments?: LiteralObject;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<Aggregate | null> {
    const hookResponse = this.composeStatementFindByIdHook(
      this.criteria.mergeQueryConstraintStatement(
        {
          // if id is a composite key, pass find arguments, example: { key1: value1, key2: value2, ... }
          where: this.toEqWhere(id ? { id } : (findArguments ?? {})),
        },
        constraint,
      ),
      handlerMeta,
      exemption,
    );

    const model = await this.executeFindFirst(hookResponse.queryStatement, handlerMeta);

    if (!model) return null;

    return model as Aggregate;
  }

  // hook when compose find by id statement
  composeStatementFindByIdHook(
    queryStatement: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  // get multiple records
  async get({
    queryStatement = {},
    constraint = {},
    handlerMeta = undefined,
    exemption = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    handlerMeta?: HandlerMeta;
    exemption?: MaskedPropertyQueryExemption;
  } = {}): Promise<Aggregate[]> {
    const hookResponse = this.composeStatementGetHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
      exemption,
    );

    const models = await this.executeFindMany(hookResponse.queryStatement, handlerMeta);

    return models as Aggregate[];
  }

  // hook when compose get statement
  composeStatementGetHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  // count records
  async count({
    queryStatement = {},
    constraint = {},
    handlerMeta = undefined,
    exemption = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    handlerMeta?: HandlerMeta;
    exemption?: MaskedPropertyQueryExemption;
  } = {}): Promise<number> {
    const hookResponse = this.composeStatementCountHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
      exemption,
    );

    return this.executeCount(hookResponse.queryStatement, handlerMeta);
  }

  // hook to add count
  composeStatementCountHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  // max records
  async max(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      handlerMeta = undefined,
      exemption = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<number> {
    const hookResponse = this.composeStatementMaxHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
      exemption,
    );

    return this.executeAggregate(
      'max',
      column,
      hookResponse.queryStatement,
      handlerMeta,
      exemption,
    );
  }

  // hook to add max
  composeStatementMaxHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  // min records
  async min(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      handlerMeta = undefined,
      exemption = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<number> {
    const hookResponse = this.composeStatementMinHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
      exemption,
    );

    return this.executeAggregate(
      'min',
      column,
      hookResponse.queryStatement,
      handlerMeta,
      exemption,
    );
  }

  // hook to add min
  composeStatementMinHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  // sum records
  async sum(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      handlerMeta = undefined,
      exemption = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<number> {
    const hookResponse = this.composeStatementSumHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
      exemption,
    );

    return this.executeAggregate(
      'sum',
      column,
      hookResponse.queryStatement,
      handlerMeta,
      exemption,
    );
  }

  // hook to add sum
  composeStatementSumHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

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
  composeStatementUpdateByIdHook(
    queryStatement: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  composeStatementUpdateHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  composeStatementDeleteHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  composeStatementDeleteByIdHook(
    queryStatement: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, handlerMeta };
  }

  composeStatementUpdateAndIncrementHook(
    queryStatement?: QueryStatement,
    handlerMeta?: HandlerMeta,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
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
        where: { id: { eq: aggregate.id } },
      }),
    }: {
      createOptions?: LiteralObject;
      dataFactory?: (aggregate: CreateInput) => LiteralObject;
      finderQueryStatement?: (aggregate: CreateInput) => QueryStatement;
    } = {},
  ): Promise<void> {
    // check if exist object in database, if allow save aggregate with the same
    // uuid, update this aggregate in database instead of create it
    const modelInDB = await this.executeFindFirst(finderQueryStatement(aggregate));

    if (modelInDB)
      throw new ConflictException(
        `Error to create ${this.aggregateName}, the id ${aggregate.id} already exist in database`,
      );

    // set auditingRunner to implement DI in auditing meta
    if (createOptions?.auditing) createOptions.auditing.auditingRunner = this.auditingRunner;

    const data = dataFactory(aggregate);
    this.stampTimestamps(data, 'create');

    const [model] = await this.executeInsert(data, createOptions);

    this.registerAudit(AuditingSideEffectEvent.CREATED, createOptions, model);

    await this.createdAggregateHook(aggregate, model as ModelClass, createOptions);
  }

  // hook called after create aggregate
  async createdAggregateHook(
    _aggregate: CreateInput,
    _model: ModelClass,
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
    // set auditingRunner to implement DI in auditing meta
    if (insertOptions?.auditing) insertOptions.auditing.auditingRunner = this.auditingRunner;

    const models = await this.executeInsert(
      aggregates.map((item) => {
        const data = dataFactory(item);
        this.stampTimestamps(data, 'create');
        return data;
      }),
      insertOptions,
    );

    this.registerAudit(AuditingSideEffectEvent.BULK_CREATED, insertOptions, models);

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
      exemption = undefined,
    }: {
      updateByIdOptions?: LiteralObject;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      dataFactory?: (aggregate: UpdateByIdInput) => LiteralObject;
      findArguments?: LiteralObject;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<void> {
    const hookResponse = this.composeStatementUpdateByIdHook(
      this.criteria.mergeQueryConstraintStatement(
        { where: this.toEqWhere(findArguments) },
        constraint,
      ),
      handlerMeta,
      exemption,
    );
    const findStatement = hookResponse.queryStatement;

    // check that model exist and capture the previous state for auditing
    const modelInDB = await this.executeFindFirst(findStatement, handlerMeta);

    if (!modelInDB) throw new NotFoundException(`${this.aggregateName} not found`);

    // clean undefined fields, to avoid update undefined fields
    const payload = Obj.removeUndefined(dataFactory(aggregate));
    this.stampTimestamps(payload, 'update');

    // set auditingRunner to implement DI in auditing meta
    if (updateByIdOptions?.auditing)
      updateByIdOptions.auditing.auditingRunner = this.auditingRunner;

    const translation = this.translateStatement(findStatement, handlerMeta);
    const [model] = await this.executeUpdate(
      payload,
      this.compileWhereSql(translation),
      updateByIdOptions,
    );

    this.registerAudit(AuditingSideEffectEvent.UPDATED, updateByIdOptions, model, modelInDB);

    await this.updatedByIdAggregateHook(aggregate, model as ModelClass, updateByIdOptions);
  }

  // hook called after update by id aggregate
  async updatedByIdAggregateHook(
    _aggregate: UpdateByIdInput,
    _model: ModelClass,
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
      exemption = undefined,
    }: {
      updateOptions?: LiteralObject;
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      dataFactory?: (aggregate: UpdateInput) => LiteralObject;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<void> {
    // check allRows variable to allow update all rows — `isEmpty` rejects
    // BOTH a missing where AND an explicit `where: {}` (truthy in JS, but
    // compiles to no SQL condition — `.where(undefined)` would otherwise
    // run an unconditional full-table UPDATE)
    if ((!queryStatement || lodash.isEmpty(queryStatement.where)) && !updateOptions?.allRows)
      throw new BadRequestException(
        'To update multiple records, you must define a where statement else use allRows: true, property in updateOptions',
      );

    // clean undefined fields, to avoid update undefined fields
    const payload = Obj.removeUndefined(dataFactory(aggregate));
    this.stampTimestamps(payload, 'update');

    // set auditingRunner to implement DI in auditing meta
    if (updateOptions?.auditing) updateOptions.auditing.auditingRunner = this.auditingRunner;

    const hookResponse = this.composeStatementUpdateHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
      exemption,
    );
    const mergedStatement = hookResponse.queryStatement;

    // capture previous rows for auditing (Drizzle has no _previousDataValues)
    const previousModels = updateOptions?.auditing
      ? await this.executeFindMany(mergedStatement, handlerMeta)
      : [];

    const translation = this.translateStatement(mergedStatement, handlerMeta);
    const models = await this.executeUpdate(
      payload,
      this.compileWhereSql(translation),
      updateOptions,
      Boolean(updateOptions?.allRows),
    );

    this.registerBulkUpdateAudit(updateOptions, models, previousModels);

    await this.updatedAggregateHook(aggregate, models, updateOptions);
  }

  // hook called after update aggregate
  async updatedAggregateHook(
    _aggregate: UpdateInput,
    _models: LiteralObject[],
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
      exemption = undefined,
    }: {
      updateAndIncrementOptions?: LiteralObject;
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      dataFactory?: (aggregate: UpdateInput) => LiteralObject;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<void> {
    // check allRows variable to allow update all rows — see `update()` above
    // for why `isEmpty` (not just `!where`) is required
    if (
      (!queryStatement || lodash.isEmpty(queryStatement.where)) &&
      !updateAndIncrementOptions?.allRows
    )
      throw new BadRequestException(
        'To update and increment multiple records, you must define a where statement else use allRows: true, property in updateAndIncrementOptions',
      );

    // clean undefined fields, to avoid update undefined fields
    const payload = Obj.removeUndefined(dataFactory(aggregate));
    this.stampTimestamps(payload, 'update');

    // set auditingRunner to implement DI in auditing meta
    if (updateAndIncrementOptions?.auditing)
      updateAndIncrementOptions.auditing.auditingRunner = this.auditingRunner;

    const hookResponse = this.composeStatementUpdateAndIncrementHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
      exemption,
    );
    const mergedStatement = hookResponse.queryStatement;

    const previousModels = updateAndIncrementOptions?.auditing
      ? await this.executeFindMany(mergedStatement, handlerMeta)
      : [];

    const translation = this.translateStatement(mergedStatement, handlerMeta);
    const models = await this.executeUpdate(
      setDrizzleIncrementFunction(this.table, payload),
      this.compileWhereSql(translation),
      updateAndIncrementOptions,
      Boolean(updateAndIncrementOptions?.allRows),
    );

    this.registerBulkUpdateAudit(updateAndIncrementOptions, models, previousModels);

    await this.updateAndIncrementAggregateHook(aggregate, models, updateAndIncrementOptions);
  }

  // hook called after increment aggregate
  async updateAndIncrementAggregateHook(
    _aggregate: UpdateInput,
    _models: LiteralObject[],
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
    // set auditingRunner to implement DI in auditing meta
    if (upsertOptions?.auditing) upsertOptions.auditing.auditingRunner = this.auditingRunner;

    const data = dataFactory(aggregate);
    this.stampTimestamps(data, 'upsert');

    const models = await this.executeUpsert(data, upsertOptions);

    this.registerAudit(AuditingSideEffectEvent.UPSERTED, upsertOptions, models);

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
      exemption = undefined,
    }: {
      deleteOptions?: LiteralObject;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
      findArguments?: LiteralObject;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<void> {
    const hookResponse = this.composeStatementDeleteByIdHook(
      this.criteria.mergeQueryConstraintStatement(
        {
          // if id is a composite key, pass find arguments, example: { key1: value1, key2: value2, ... }
          where: this.toEqWhere(id ? { id } : (findArguments ?? {})),
        },
        constraint,
      ),
      handlerMeta,
      exemption,
    );
    const findStatement = hookResponse.queryStatement;

    // check that aggregate exist and capture the previous state for auditing
    const model = await this.executeFindFirst(findStatement, handlerMeta);

    if (!model) throw new NotFoundException(`${this.aggregateName} not found`);

    // set auditingRunner to implement DI in auditing meta
    if (deleteOptions?.auditing) deleteOptions.auditing.auditingRunner = this.auditingRunner;

    const translation = this.translateStatement(findStatement, handlerMeta);
    await this.executeDelete(this.compileWhereSql(translation), deleteOptions);

    this.registerAudit(AuditingSideEffectEvent.DELETED, deleteOptions, model);
  }

  async delete({
    deleteOptions = undefined,
    queryStatement = {},
    constraint = {},
    handlerMeta = undefined,
    exemption = undefined,
  }: {
    deleteOptions?: LiteralObject;
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    handlerMeta?: HandlerMeta;
    exemption?: MaskedPropertyQueryExemption;
  } = {}): Promise<void> {
    // check allRows variable to allow delete all rows — see `update()` above
    // for why `isEmpty` (not just `!where`) is required
    if ((!queryStatement || lodash.isEmpty(queryStatement.where)) && !deleteOptions?.allRows)
      throw new BadRequestException(
        'To delete multiple records, you must define a where statement',
      );

    // set auditingRunner to implement DI in auditing meta
    if (deleteOptions?.auditing) deleteOptions.auditing.auditingRunner = this.auditingRunner;

    const hookResponse = this.composeStatementDeleteHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      handlerMeta,
      exemption,
    );
    const mergedStatement = hookResponse.queryStatement;

    const translation = this.translateStatement(mergedStatement, handlerMeta);
    const models = await this.executeDelete(
      this.compileWhereSql(translation),
      deleteOptions,
      Boolean(deleteOptions?.allRows),
    );

    for (const model of models) {
      this.registerAudit(AuditingSideEffectEvent.DELETED, deleteOptions, model);
    }
  }

  // ────────────────────────────────────────────────────────────────
  // auditing wiring — explicit calls, no lifecycle hooks (D5)
  // ────────────────────────────────────────────────────────────────

  protected registerAudit(
    event: AuditingSideEffectEvent,
    options: LiteralObject | undefined,
    data: LiteralObject | LiteralObject[],
    previousData?: LiteralObject | LiteralObject[],
  ): void {
    DrizzleAuditingAgent.registerSideEffect({
      auditing: options?.auditing,
      event,
      modelPath: this.modelPath ?? this.aggregateName,
      modelName: this.aggregateName,
      data,
      previousData,
    });
  }

  protected registerBulkUpdateAudit(
    options: LiteralObject | undefined,
    models: LiteralObject[],
    previousModels: LiteralObject[],
  ): void {
    if (!options?.auditing) return;

    const previousById = new Map(previousModels.map((model) => [model.id, model]));
    for (const model of models) {
      this.registerAudit(
        AuditingSideEffectEvent.UPDATED,
        options,
        model,
        previousById.get(model.id) ?? {},
      );
    }
  }

  /**
   * Stamps createdAt/updatedAt timestamps on the data object only if the
   * table declares those columns — Drizzle never auto-stamps, and catalyst
   * models are declared with `timestamps: false`.
   */
  protected stampTimestamps(data: LiteralObject, operation: 'create' | 'update' | 'upsert'): void {
    const columns = this.table as Record<string, unknown>;
    const now = new Date().toISOString();

    if (columns.createdAt !== undefined && (operation === 'create' || operation === 'upsert')) {
      // on upsert, only set createdAt if not already provided — avoids overwriting on update path
      if (operation === 'create' || !data.createdAt) {
        data.createdAt = now;
      }
    }

    if (columns.updatedAt !== undefined) {
      data.updatedAt = now;
    }
  }
}
