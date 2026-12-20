import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
// lodash has no named ESM exports — default import + property access (packages/core-back/CLAUDE.md).
import lodash from 'lodash';
import { IRepository, QueryStatement } from '../../../../domain/persistence/index.js';
import { AggregateBase, IMapper, Obj, Pagination } from '../../../../domain/shared/index.js';
import {
  AuditingSideEffectEvent,
  CQMetadata,
  HookResponse,
  LiteralObject,
} from '../../../../domain/types/index.js';
import { UuidValueObject } from '../../../../domain/value-objects/index.js';
// Deep import — see the note on the same import in drizzle-base.repository.ts (design D3).
import { MaskedPropertyQueryExemption } from '../../../../modules/type-handlers/masked-properties/masked-property-exemption.js';
import { setDrizzleIncrementFunction } from '../functions/set-drizzle-increment.function.js';
import { DrizzleRepositoryBase } from './drizzle-base.repository.js';

/**
 * Drizzle successor of `SequelizeRepository`: the aggregate-flavored base
 * repository (CQMetadata + mapper) implementing the `IRepository` port
 * unchanged behind the same abstractions (HR-PORTS-001 COMPLY). Reads run
 * in two steps (core select builder for the parent rows, RQB v2 for the relations); writes use
 * explicit `.returning()`; the Drizzle `tx` handle threads through
 * `repositoryOptions.transaction`.
 */
export abstract class DrizzleRepository<_ModelClass extends object, Aggregate extends AggregateBase>
  extends DrizzleRepositoryBase
  implements IRepository<Aggregate>
{
  public mapper!: IMapper;

  async paginate({
    queryStatement = {},
    constraint = {},
    cQMetadata = undefined,
    exemption = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
    exemption?: MaskedPropertyQueryExemption;
  } = {}): Promise<Pagination<Aggregate>> {
    // total: records in the constraint scope only (parity with findAndCountAll's outer count)
    const hookCountResponse = this.countStatementPaginateHook(
      { ...constraint },
      cQMetadata,
      exemption,
    );
    const total = await this.executeCount(hookCountResponse.queryStatement, cQMetadata);

    const hookComposeResponse = this.composeStatementPaginateHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      cQMetadata,
      exemption,
    );

    // count: records matching the merged query (before limit/offset — $count carries only the where)
    const count = await this.executeCount(hookComposeResponse.queryStatement, cQMetadata);
    const rows = await this.executeFindMany(hookComposeResponse.queryStatement, cQMetadata);

    return {
      total,
      count,
      rows: cQMetadata?.excludeMapModelToAggregate
        ? (rows as Aggregate[])
        : (this.mapper.mapModelsToAggregates(rows, cQMetadata) as Aggregate[]),
    };
  }

  // hook when pagination count is done
  countStatementPaginateHook(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  // hook when compose pagination statement
  composeStatementPaginateHook(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  async find({
    queryStatement = {},
    constraint = {},
    cQMetadata = undefined,
    exemption = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
    exemption?: MaskedPropertyQueryExemption;
  } = {}): Promise<Aggregate | null> {
    const hookResponse = this.composeStatementFindHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      cQMetadata,
      exemption,
    );

    const model = await this.executeFindFirst(hookResponse.queryStatement, cQMetadata);

    if (!model) return null;

    if (cQMetadata?.excludeMapModelToAggregate) return model as Aggregate;

    return this.mapper.mapModelToAggregate(model, cQMetadata) as Aggregate;
  }

  // hook when compose find statement
  composeStatementFindHook(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  async findById(
    id: UuidValueObject | string | undefined,
    {
      constraint = {},
      cQMetadata = undefined,
      findArguments = undefined,
      exemption = undefined,
    }: {
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      findArguments?: LiteralObject;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<Aggregate | null> {
    const idValue = typeof id === 'string' ? id : id?.value;

    const hookResponse = this.composeStatementFindByIdHook(
      this.composeByIdStatement(
        // if id is a composite key, pass find arguments, example: { key1: value1, key2: value2, ... }
        this.toEqWhere(idValue ? { id: idValue } : (findArguments ?? {})),
        constraint,
      ),
      cQMetadata,
      exemption,
    );

    const model = await this.executeFindFirst(hookResponse.queryStatement, cQMetadata);

    if (!model) return null;

    if (cQMetadata?.excludeMapModelToAggregate) return model as Aggregate;

    return this.mapper.mapModelToAggregate(model, cQMetadata) as Aggregate;
  }

  // hook when compose find by id statement
  composeStatementFindByIdHook(
    queryStatement: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  // get multiple records
  async get({
    queryStatement = {},
    constraint = {},
    cQMetadata = undefined,
    exemption = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
    exemption?: MaskedPropertyQueryExemption;
  } = {}): Promise<Aggregate[]> {
    const hookResponse = this.composeStatementGetHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      cQMetadata,
      exemption,
    );

    const models = await this.executeFindMany(hookResponse.queryStatement, cQMetadata);

    if (cQMetadata?.excludeMapModelToAggregate) return models as Aggregate[];

    return this.mapper.mapModelsToAggregates(models, cQMetadata) as Aggregate[];
  }

  // hook when compose get statement
  composeStatementGetHook(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  // count records
  async count({
    queryStatement = {},
    constraint = {},
    cQMetadata = undefined,
    exemption = undefined,
  }: {
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
    exemption?: MaskedPropertyQueryExemption;
  } = {}): Promise<number> {
    const hookResponse = this.composeStatementCountHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      cQMetadata,
      exemption,
    );

    return this.executeCount(hookResponse.queryStatement, cQMetadata);
  }

  // hook to add count
  composeStatementCountHook(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  // max records
  async max(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      cQMetadata = undefined,
      exemption = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<number> {
    const hookResponse = this.composeStatementMaxHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      cQMetadata,
      exemption,
    );

    return this.executeAggregate('max', column, hookResponse.queryStatement, cQMetadata, exemption);
  }

  // hook to add max
  composeStatementMaxHook(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  // min records
  async min(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      cQMetadata = undefined,
      exemption = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<number> {
    const hookResponse = this.composeStatementMinHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      cQMetadata,
      exemption,
    );

    return this.executeAggregate('min', column, hookResponse.queryStatement, cQMetadata, exemption);
  }

  // hook to add min
  composeStatementMinHook(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  // sum records
  async sum(
    column: string,
    {
      queryStatement = {},
      constraint = {},
      cQMetadata = undefined,
      exemption = undefined,
    }: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<number> {
    const hookResponse = this.composeStatementSumHook(
      this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
      cQMetadata,
      exemption,
    );

    return this.executeAggregate('sum', column, hookResponse.queryStatement, cQMetadata, exemption);
  }

  // hook to add sum
  composeStatementSumHook(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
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
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  composeStatementUpdateHook(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  composeStatementDeleteHook(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  composeStatementDeleteByIdHook(
    queryStatement: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  composeStatementUpdateAndIncrementHook(
    queryStatement?: QueryStatement,
    cQMetadata?: CQMetadata,
    exemption?: MaskedPropertyQueryExemption,
  ): HookResponse {
    this.assertQueryAvoidsMaskedProperties(queryStatement, exemption);
    return { queryStatement, cQMetadata };
  }

  // ******************
  // ** side effects **
  // ******************

  async create(
    aggregate: Aggregate,
    {
      createOptions = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toRepository(),
      // arguments to find object and check if object is duplicated
      finderQueryStatement = (aggregate: Aggregate) => ({
        where: { id: { eq: aggregate.id!['value'] } },
      }),
    }: {
      createOptions?: LiteralObject;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
      finderQueryStatement?: (aggregate: Aggregate) => QueryStatement;
    } = {},
  ): Promise<void> {
    await this.runAuditedWrite(createOptions, async (options, audit) => {
      // check if exist object in database, if allow save aggregate with the same
      // uuid, update this aggregate in database instead of create it
      const modelInDB = await this.executeFindFirst(
        finderQueryStatement(aggregate),
        this.readMetaOnWriteTransaction<CQMetadata>(undefined, options),
      );

      if (modelInDB)
        throw new ConflictException(
          `Error to create ${this.aggregateName}, the id ${aggregate.id!['value']} already exist in database`,
        );

      const [model] = await this.executeInsert(dataFactory(aggregate), options);

      await audit(AuditingSideEffectEvent.CREATED, [model]);

      await this.createdAggregateHook(aggregate, model, options);
    });
  }

  // hook called after create aggregate
  async createdAggregateHook(
    _aggregate: Aggregate,
    _model: LiteralObject,
    _createOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async insert(
    aggregates: Aggregate[],
    {
      insertOptions = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toRepository(),
    }: {
      insertOptions?: LiteralObject;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
    } = {},
  ): Promise<void> {
    await this.runAuditedWrite(insertOptions, async (options, audit) => {
      const { inserted, updated } = await this.executeInsertWithOutcome(
        aggregates.map((item) => dataFactory(item)),
        options,
      );

      await audit(AuditingSideEffectEvent.BULK_CREATED, inserted);
      await audit(AuditingSideEffectEvent.UPSERTED, updated);

      await this.insertedAggregateHook(aggregates, options);
    });
  }

  // hook called after insert aggregates
  async insertedAggregateHook(
    _aggregates: Aggregate[],
    _insertOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async updateById(
    aggregate: Aggregate,
    {
      updateByIdOptions = undefined,
      constraint = {},
      cQMetadata = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toRepository(),
      // arguments to find object to update, with i18n we use langId and id relationship with parent entity
      findArguments = { id: aggregate.id!['value'] },
      exemption = undefined,
    }: {
      updateByIdOptions?: LiteralObject;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
      findArguments?: LiteralObject;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<void> {
    await this.runAuditedWrite(updateByIdOptions, async (options, audit) => {
      const readMeta = this.readMetaOnWriteTransaction(cQMetadata, options);
      const hookResponse = this.composeStatementUpdateByIdHook(
        this.composeByIdStatement(this.toEqWhere(findArguments), constraint),
        readMeta,
        exemption,
      );
      const findStatement = hookResponse.queryStatement;

      // check that model exist and capture the previous state for auditing
      const modelInDB = await this.executeFindFirst(findStatement, readMeta);

      if (!modelInDB) throw new NotFoundException(`${this.aggregateName} not found`);

      // clean undefined fields, to avoid update undefined fields
      const payload = Obj.removeUndefined(dataFactory(aggregate));

      const translation = this.translateStatement(findStatement, readMeta);
      const [model] = await this.executeUpdate(payload, this.compileWhereSql(translation), options);

      await audit(AuditingSideEffectEvent.UPDATED, [model], [modelInDB]);

      await this.updatedByIdAggregateHook(aggregate, model, options);
    });
  }

  // hook called after update by id aggregate
  async updatedByIdAggregateHook(
    _aggregate: Aggregate,
    _model: LiteralObject,
    _updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async update(
    aggregate: Aggregate,
    {
      updateOptions = undefined,
      queryStatement = {},
      constraint = {},
      cQMetadata = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toRepository(),
      exemption = undefined,
    }: {
      updateOptions?: LiteralObject;
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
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

    await this.runAuditedWrite(updateOptions, async (options, audit) => {
      const readMeta = this.readMetaOnWriteTransaction(cQMetadata, options);
      const hookResponse = this.composeStatementUpdateHook(
        this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
        readMeta,
        exemption,
      );
      const mergedStatement = hookResponse.queryStatement;

      // previous rows of exactly the rows the UPDATE touches: only its where (no relations, limit,
      // offset or order) so the audit holds physical columns of those rows (Drizzle has no
      // _previousDataValues)
      const previousModels = this.auditing
        ? await this.executeFindMany({ where: mergedStatement?.where }, readMeta)
        : [];

      const translation = this.translateStatement(mergedStatement, readMeta);
      const models = await this.executeUpdate(
        payload,
        this.compileWhereSql(translation),
        options,
        Boolean(options?.allRows),
      );

      await audit(AuditingSideEffectEvent.BULK_UPDATED, models, previousModels);

      await this.updatedAggregateHook(aggregate, models, options);
    });
  }

  // hook called after update aggregate
  async updatedAggregateHook(
    _aggregate: Aggregate,
    _models: LiteralObject[],
    _updateOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async updateAndIncrement(
    aggregate: Aggregate,
    {
      updateAndIncrementOptions = undefined,
      queryStatement = {},
      constraint = {},
      cQMetadata = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toRepository(),
      exemption = undefined,
    }: {
      updateAndIncrementOptions?: LiteralObject;
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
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

    await this.runAuditedWrite(updateAndIncrementOptions, async (options, audit) => {
      const readMeta = this.readMetaOnWriteTransaction(cQMetadata, options);
      const hookResponse = this.composeStatementUpdateAndIncrementHook(
        this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
        readMeta,
        exemption,
      );
      const mergedStatement = hookResponse.queryStatement;

      const previousModels = this.auditing
        ? await this.executeFindMany({ where: mergedStatement?.where }, readMeta)
        : [];

      const translation = this.translateStatement(mergedStatement, readMeta);
      const models = await this.executeUpdate(
        setDrizzleIncrementFunction(this.table, payload),
        this.compileWhereSql(translation),
        options,
        Boolean(options?.allRows),
      );

      await audit(AuditingSideEffectEvent.BULK_UPDATED, models, previousModels);

      await this.updateAndIncrementAggregateHook(aggregate, models, options);
    });
  }

  // hook called after increment aggregate
  async updateAndIncrementAggregateHook(
    _aggregate: Aggregate,
    _models: LiteralObject[],
    _updateAndIncrementOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async upsert(
    aggregate: Aggregate,
    {
      upsertOptions = undefined,
      dataFactory = (aggregate: Aggregate) => aggregate.toRepository(),
    }: {
      upsertOptions?: LiteralObject;
      dataFactory?: (aggregate: Aggregate) => LiteralObject;
    } = {},
  ): Promise<void> {
    await this.runAuditedWrite(upsertOptions, async (options, audit) => {
      const models = await this.executeUpsert(dataFactory(aggregate), options);

      await audit(AuditingSideEffectEvent.UPSERTED, models);

      await this.upsertedAggregateHook(aggregate, options);
    });
  }

  // hook called after upsert aggregates
  async upsertedAggregateHook(
    _aggregates: Aggregate,
    _upsertOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }

  async deleteById(
    id: UuidValueObject | string | undefined,
    {
      deleteOptions = undefined,
      constraint = {},
      cQMetadata = undefined,
      findArguments = undefined,
      exemption = undefined,
    }: {
      deleteOptions?: LiteralObject;
      constraint?: QueryStatement;
      cQMetadata?: CQMetadata;
      findArguments?: LiteralObject;
      exemption?: MaskedPropertyQueryExemption;
    } = {},
  ): Promise<void> {
    const idValue = typeof id === 'string' ? id : id?.value;

    await this.runAuditedWrite(deleteOptions, async (options, audit) => {
      const readMeta = this.readMetaOnWriteTransaction(cQMetadata, options);
      const hookResponse = this.composeStatementDeleteByIdHook(
        this.composeByIdStatement(
          // if id is a composite key, pass find arguments, example: { key1: value1, key2: value2, ... }
          this.toEqWhere(idValue ? { id: idValue } : (findArguments ?? {})),
          constraint,
        ),
        readMeta,
        exemption,
      );
      const findStatement = hookResponse.queryStatement;

      // check that aggregate exist and capture the previous state for auditing
      const model = await this.executeFindFirst(findStatement, readMeta);

      if (!model) throw new NotFoundException(`${this.aggregateName} not found`);

      await this.deletingAggregateHook(async () => [model as LiteralObject], options);

      const translation = this.translateStatement(findStatement, readMeta);
      const deleted = await this.executeDelete(this.compileWhereSql(translation), options);

      // audit what the DELETE removed, not the pre-read: a row that vanished in between is a
      // not-found, and the transaction rolls back
      if (this.auditing && deleted.length === 0) {
        throw new NotFoundException(`${this.aggregateName} not found`);
      }
      await audit(AuditingSideEffectEvent.DELETED, deleted);
    });
  }

  async delete({
    deleteOptions = undefined,
    queryStatement = {},
    constraint = {},
    cQMetadata = undefined,
    exemption = undefined,
  }: {
    deleteOptions?: LiteralObject;
    queryStatement?: QueryStatement;
    constraint?: QueryStatement;
    cQMetadata?: CQMetadata;
    exemption?: MaskedPropertyQueryExemption;
  } = {}): Promise<void> {
    // check allRows variable to allow delete all rows — see `update()` above
    // for why `isEmpty` (not just `!where`) is required
    if ((!queryStatement || lodash.isEmpty(queryStatement.where)) && !deleteOptions?.allRows)
      throw new BadRequestException(
        'To delete multiple records, you must define a where statement',
      );

    await this.runAuditedWrite(deleteOptions, async (options, audit) => {
      const readMeta = this.readMetaOnWriteTransaction(cQMetadata, options);
      const hookResponse = this.composeStatementDeleteHook(
        this.criteria.mergeQueryConstraintStatement(queryStatement, constraint),
        readMeta,
        exemption,
      );
      const mergedStatement = hookResponse.queryStatement;

      await this.deletingAggregateHook(
        // Only `where` selects the rows: the DELETE ignores `limit`, `offset`, `order` and
        // `aggregation`, so reading with them would audit a different set than the one deleted.
        async () =>
          (await this.executeFindMany(
            // `where` only when present: the Query DSL validator rejects a key holding `undefined`.
            mergedStatement?.where ? { where: mergedStatement.where } : {},
            readMeta,
          )) as LiteralObject[],
        options,
      );

      const translation = this.translateStatement(mergedStatement, readMeta);
      const models = await this.executeDelete(
        this.compileWhereSql(translation),
        options,
        Boolean(options?.allRows),
      );

      await audit(AuditingSideEffectEvent.BULK_DELETED, models);
    });
  }

  /**
   * Hook called before `deleteById` and `delete` remove their rows, on the write transaction.
   * `readModels` reads the rows about to be deleted, on that transaction, only when called. A
   * parent of an audited pivot reads its links here, before the foreign key cascade removes them.
   */
  async deletingAggregateHook(
    _readModels: () => Promise<LiteralObject[]>,
    _deleteOptions?: LiteralObject,
  ): Promise<void> {
    /**/
  }
}
