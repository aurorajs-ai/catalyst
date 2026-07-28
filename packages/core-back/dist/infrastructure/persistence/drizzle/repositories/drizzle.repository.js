"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DrizzleRepository = void 0;
const common_1 = require("@nestjs/common");
const lodash_1 = require("lodash");
const shared_1 = require("../../../../domain/shared");
const types_1 = require("../../../../domain/types");
const drizzle_auditing_agent_1 = require("../drizzle-auditing-agent");
const set_drizzle_increment_function_1 = require("../functions/set-drizzle-increment.function");
const drizzle_base_repository_1 = require("./drizzle-base.repository");
/**
 * Drizzle successor of `SequelizeRepository`: the aggregate-flavored base
 * repository (CQMetadata + mapper) implementing the `IRepository` port
 * unchanged behind the same abstractions (HR-PORTS-001 COMPLY). Reads run
 * through RQB v2 (`db.query`) with the core-builder fallback; writes use
 * explicit `.returning()`; the Drizzle `tx` handle threads through
 * `repositoryOptions.transaction`.
 */
class DrizzleRepository extends drizzle_base_repository_1.DrizzleRepositoryBase {
    async paginate({ queryStatement = {}, constraint = {}, cQMetadata = undefined, } = {}) {
        // total: records in the constraint scope only (parity with findAndCountAll's outer count)
        const hookCountResponse = this.countStatementPaginateHook({ ...constraint }, cQMetadata);
        const total = await this.executeCount(hookCountResponse.queryStatement, cQMetadata);
        const hookComposeResponse = this.composeStatementPaginateHook(this.criteria.mergeQueryConstraintStatement(queryStatement, constraint), cQMetadata);
        // count: records matching the merged query (before limit/offset — $count carries only the where)
        const count = await this.executeCount(hookComposeResponse.queryStatement, cQMetadata);
        const rows = await this.executeFindMany(hookComposeResponse.queryStatement, cQMetadata);
        return {
            total,
            count,
            rows: cQMetadata?.excludeMapModelToAggregate
                ? rows
                : this.mapper.mapModelsToAggregates(rows, cQMetadata),
        };
    }
    // hook when pagination count is done
    countStatementPaginateHook(queryStatement, cQMetadata) {
        return { queryStatement, cQMetadata };
    }
    // hook when compose pagination statement
    composeStatementPaginateHook(queryStatement, cQMetadata) {
        return { queryStatement, cQMetadata };
    }
    async find({ queryStatement = {}, constraint = {}, cQMetadata = undefined, } = {}) {
        const hookResponse = this.composeStatementFindHook(this.criteria.mergeQueryConstraintStatement(queryStatement, constraint), cQMetadata);
        const model = await this.executeFindFirst(hookResponse.queryStatement, cQMetadata);
        if (!model)
            return null;
        if (cQMetadata?.excludeMapModelToAggregate)
            return model;
        return this.mapper.mapModelToAggregate(model, cQMetadata);
    }
    // hook when compose find statement
    composeStatementFindHook(queryStatement, cQMetadata) {
        return { queryStatement, cQMetadata };
    }
    async findById(id, { constraint = {}, cQMetadata = undefined, findArguments = undefined, } = {}) {
        const idValue = typeof id === 'string' ? id : id?.value;
        const hookResponse = this.composeStatementFindByIdHook(this.criteria.mergeQueryConstraintStatement({
            // if id is a composite key, pass find arguments, example: { key1: value1, key2: value2, ... }
            where: this.toEqWhere(idValue ? { id: idValue } : (findArguments ?? {})),
        }, constraint), cQMetadata);
        const model = await this.executeFindFirst(hookResponse.queryStatement, cQMetadata);
        if (!model)
            return null;
        if (cQMetadata?.excludeMapModelToAggregate)
            return model;
        return this.mapper.mapModelToAggregate(model, cQMetadata);
    }
    // hook when compose find by id statement
    composeStatementFindByIdHook(queryStatement, cQMetadata) {
        return { queryStatement, cQMetadata };
    }
    // get multiple records
    async get({ queryStatement = {}, constraint = {}, cQMetadata = undefined, } = {}) {
        const hookResponse = this.composeStatementGetHook(this.criteria.mergeQueryConstraintStatement(queryStatement, constraint), cQMetadata);
        const models = await this.executeFindMany(hookResponse.queryStatement, cQMetadata);
        if (cQMetadata?.excludeMapModelToAggregate)
            return models;
        return this.mapper.mapModelsToAggregates(models, cQMetadata);
    }
    // hook when compose get statement
    composeStatementGetHook(queryStatement, cQMetadata) {
        return { queryStatement, cQMetadata };
    }
    // count records
    async count({ queryStatement = {}, constraint = {}, cQMetadata = undefined, } = {}) {
        const hookResponse = this.composeStatementCountHook(this.criteria.mergeQueryConstraintStatement(queryStatement, constraint), cQMetadata);
        return this.executeCount(hookResponse.queryStatement, cQMetadata);
    }
    // hook to add count
    composeStatementCountHook(queryStatement, cQMetadata) {
        return { queryStatement, cQMetadata };
    }
    // max records
    async max(column, { queryStatement = {}, constraint = {}, cQMetadata = undefined, } = {}) {
        const hookResponse = this.composeStatementMaxHook(this.criteria.mergeQueryConstraintStatement(queryStatement, constraint), cQMetadata);
        return this.executeAggregate('max', column, hookResponse.queryStatement, cQMetadata);
    }
    // hook to add max
    composeStatementMaxHook(queryStatement, cQMetadata) {
        return { queryStatement, cQMetadata };
    }
    // min records
    async min(column, { queryStatement = {}, constraint = {}, cQMetadata = undefined, } = {}) {
        const hookResponse = this.composeStatementMinHook(this.criteria.mergeQueryConstraintStatement(queryStatement, constraint), cQMetadata);
        return this.executeAggregate('min', column, hookResponse.queryStatement, cQMetadata);
    }
    // hook to add min
    composeStatementMinHook(queryStatement, cQMetadata) {
        return { queryStatement, cQMetadata };
    }
    // sum records
    async sum(column, { queryStatement = {}, constraint = {}, cQMetadata = undefined, } = {}) {
        const hookResponse = this.composeStatementSumHook(this.criteria.mergeQueryConstraintStatement(queryStatement, constraint), cQMetadata);
        return this.executeAggregate('sum', column, hookResponse.queryStatement, cQMetadata);
    }
    // hook to add sum
    composeStatementSumHook(queryStatement, cQMetadata) {
        return { queryStatement, cQMetadata };
    }
    // ******************
    // ** side effects **
    // ******************
    async create(aggregate, { createOptions = undefined, dataFactory = (aggregate) => aggregate.toRepository(), 
    // arguments to find object and check if object is duplicated
    finderQueryStatement = (aggregate) => ({
        where: { id: { eq: aggregate.id['value'] } },
    }), } = {}) {
        // check if exist object in database, if allow save aggregate with the same
        // uuid, update this aggregate in database instead of create it
        const modelInDB = await this.executeFindFirst(finderQueryStatement(aggregate));
        if (modelInDB)
            throw new common_1.ConflictException(`Error to create ${this.aggregateName}, the id ${aggregate.id['value']} already exist in database`);
        // set auditingRunner to implement DI in auditing meta
        if (createOptions?.auditing)
            createOptions.auditing.auditingRunner = this.auditingRunner;
        const [model] = await this.executeInsert(dataFactory(aggregate), createOptions);
        this.registerAudit(types_1.AuditingSideEffectEvent.CREATED, createOptions, model);
        await this.createdAggregateHook(aggregate, model, createOptions);
    }
    // hook called after create aggregate
    async createdAggregateHook(_aggregate, _model, _createOptions) {
        /**/
    }
    async insert(aggregates, { insertOptions = undefined, dataFactory = (aggregate) => aggregate.toRepository(), } = {}) {
        // set auditingRunner to implement DI in auditing meta
        if (insertOptions?.auditing)
            insertOptions.auditing.auditingRunner = this.auditingRunner;
        const models = await this.executeInsert(aggregates.map((item) => dataFactory(item)), insertOptions);
        this.registerAudit(types_1.AuditingSideEffectEvent.BULK_CREATED, insertOptions, models);
        await this.insertedAggregateHook(aggregates, insertOptions);
    }
    // hook called after insert aggregates
    async insertedAggregateHook(_aggregates, _insertOptions) {
        /**/
    }
    async updateById(aggregate, { updateByIdOptions = undefined, constraint = {}, cQMetadata = undefined, dataFactory = (aggregate) => aggregate.toRepository(), 
    // arguments to find object to update, with i18n we use langId and id relationship with parent entity
    findArguments = { id: aggregate.id['value'] }, } = {}) {
        const findStatement = this.criteria.mergeQueryConstraintStatement({ where: this.toEqWhere(findArguments) }, constraint);
        // check that model exist and capture the previous state for auditing
        const modelInDB = await this.executeFindFirst(findStatement, cQMetadata);
        if (!modelInDB)
            throw new common_1.NotFoundException(`${this.aggregateName} not found`);
        // clean undefined fields, to avoid update undefined fields
        const payload = shared_1.Obj.removeUndefined(dataFactory(aggregate));
        // set auditingRunner to implement DI in auditing meta
        if (updateByIdOptions?.auditing)
            updateByIdOptions.auditing.auditingRunner = this.auditingRunner;
        const translation = this.translateStatement(findStatement, cQMetadata);
        const [model] = await this.executeUpdate(payload, this.compileWhereSql(translation), updateByIdOptions);
        this.registerAudit(types_1.AuditingSideEffectEvent.UPDATED, updateByIdOptions, model, modelInDB);
        await this.updatedByIdAggregateHook(aggregate, model, updateByIdOptions);
    }
    // hook called after update by id aggregate
    async updatedByIdAggregateHook(_aggregate, _model, _updateByIdOptions) {
        /**/
    }
    async update(aggregate, { updateOptions = undefined, queryStatement = {}, constraint = {}, cQMetadata = undefined, dataFactory = (aggregate) => aggregate.toRepository(), } = {}) {
        // check allRows variable to allow update all rows — `isEmpty` rejects
        // BOTH a missing where AND an explicit `where: {}` (truthy in JS, but
        // compiles to no SQL condition — `.where(undefined)` would otherwise
        // run an unconditional full-table UPDATE)
        if ((!queryStatement || (0, lodash_1.isEmpty)(queryStatement.where)) && !updateOptions?.allRows)
            throw new common_1.BadRequestException('To update multiple records, you must define a where statement else use allRows: true, property in updateOptions');
        // clean undefined fields, to avoid update undefined fields
        const payload = shared_1.Obj.removeUndefined(dataFactory(aggregate));
        // set auditingRunner to implement DI in auditing meta
        if (updateOptions?.auditing)
            updateOptions.auditing.auditingRunner = this.auditingRunner;
        const mergedStatement = this.criteria.mergeQueryConstraintStatement(queryStatement, constraint);
        // capture previous rows for auditing (Drizzle has no _previousDataValues)
        const previousModels = updateOptions?.auditing
            ? await this.executeFindMany(mergedStatement, cQMetadata)
            : [];
        const translation = this.translateStatement(mergedStatement, cQMetadata);
        const models = await this.executeUpdate(payload, this.compileWhereSql(translation), updateOptions, Boolean(updateOptions?.allRows));
        this.registerBulkUpdateAudit(updateOptions, models, previousModels);
        await this.updatedAggregateHook(aggregate, models, updateOptions);
    }
    // hook called after update aggregate
    async updatedAggregateHook(_aggregate, _models, _updateOptions) {
        /**/
    }
    async updateAndIncrement(aggregate, { updateAndIncrementOptions = undefined, queryStatement = {}, constraint = {}, cQMetadata = undefined, dataFactory = (aggregate) => aggregate.toRepository(), } = {}) {
        // check allRows variable to allow update all rows — see `update()` above
        // for why `isEmpty` (not just `!where`) is required
        if ((!queryStatement || (0, lodash_1.isEmpty)(queryStatement.where)) && !updateAndIncrementOptions?.allRows)
            throw new common_1.BadRequestException('To update and increment multiple records, you must define a where statement else use allRows: true, property in updateAndIncrementOptions');
        // clean undefined fields, to avoid update undefined fields
        const payload = shared_1.Obj.removeUndefined(dataFactory(aggregate));
        // set auditingRunner to implement DI in auditing meta
        if (updateAndIncrementOptions?.auditing)
            updateAndIncrementOptions.auditing.auditingRunner = this.auditingRunner;
        const mergedStatement = this.criteria.mergeQueryConstraintStatement(queryStatement, constraint);
        const previousModels = updateAndIncrementOptions?.auditing
            ? await this.executeFindMany(mergedStatement, cQMetadata)
            : [];
        const translation = this.translateStatement(mergedStatement, cQMetadata);
        const models = await this.executeUpdate((0, set_drizzle_increment_function_1.setDrizzleIncrementFunction)(this.table, payload), this.compileWhereSql(translation), updateAndIncrementOptions, Boolean(updateAndIncrementOptions?.allRows));
        this.registerBulkUpdateAudit(updateAndIncrementOptions, models, previousModels);
        await this.updateAndIncrementAggregateHook(aggregate, models, updateAndIncrementOptions);
    }
    // hook called after increment aggregate
    async updateAndIncrementAggregateHook(_aggregate, _models, _updateAndIncrementOptions) {
        /**/
    }
    async upsert(aggregate, { upsertOptions = undefined, dataFactory = (aggregate) => aggregate.toRepository(), } = {}) {
        // set auditingRunner to implement DI in auditing meta
        if (upsertOptions?.auditing)
            upsertOptions.auditing.auditingRunner = this.auditingRunner;
        const models = await this.executeUpsert(dataFactory(aggregate), upsertOptions);
        this.registerAudit(types_1.AuditingSideEffectEvent.UPSERTED, upsertOptions, models);
        await this.upsertedAggregateHook(aggregate, upsertOptions);
    }
    // hook called after upsert aggregates
    async upsertedAggregateHook(_aggregates, _upsertOptions) {
        /**/
    }
    async deleteById(id, { deleteOptions = undefined, constraint = {}, cQMetadata = undefined, findArguments = undefined, } = {}) {
        const idValue = typeof id === 'string' ? id : id?.value;
        const findStatement = this.criteria.mergeQueryConstraintStatement({
            // if id is a composite key, pass find arguments, example: { key1: value1, key2: value2, ... }
            where: this.toEqWhere(idValue ? { id: idValue } : (findArguments ?? {})),
        }, constraint);
        // check that aggregate exist and capture the previous state for auditing
        const model = await this.executeFindFirst(findStatement, cQMetadata);
        if (!model)
            throw new common_1.NotFoundException(`${this.aggregateName} not found`);
        // set auditingRunner to implement DI in auditing meta
        if (deleteOptions?.auditing)
            deleteOptions.auditing.auditingRunner = this.auditingRunner;
        const translation = this.translateStatement(findStatement, cQMetadata);
        await this.executeDelete(this.compileWhereSql(translation), deleteOptions);
        this.registerAudit(types_1.AuditingSideEffectEvent.DELETED, deleteOptions, model);
    }
    async delete({ deleteOptions = undefined, queryStatement = {}, constraint = {}, cQMetadata = undefined, } = {}) {
        // check allRows variable to allow delete all rows — see `update()` above
        // for why `isEmpty` (not just `!where`) is required
        if ((!queryStatement || (0, lodash_1.isEmpty)(queryStatement.where)) && !deleteOptions?.allRows)
            throw new common_1.BadRequestException('To delete multiple records, you must define a where statement');
        // set auditingRunner to implement DI in auditing meta
        if (deleteOptions?.auditing)
            deleteOptions.auditing.auditingRunner = this.auditingRunner;
        const mergedStatement = this.criteria.mergeQueryConstraintStatement(queryStatement, constraint);
        const translation = this.translateStatement(mergedStatement, cQMetadata);
        const models = await this.executeDelete(this.compileWhereSql(translation), deleteOptions, Boolean(deleteOptions?.allRows));
        for (const model of models) {
            this.registerAudit(types_1.AuditingSideEffectEvent.DELETED, deleteOptions, model);
        }
    }
    // ────────────────────────────────────────────────────────────────
    // auditing wiring — explicit calls, no lifecycle hooks (D5)
    // ────────────────────────────────────────────────────────────────
    registerAudit(event, options, data, previousData) {
        drizzle_auditing_agent_1.DrizzleAuditingAgent.registerSideEffect({
            auditing: options?.auditing,
            event,
            modelPath: this.modelPath ?? this.aggregateName,
            modelName: this.aggregateName,
            data,
            previousData,
        });
    }
    registerBulkUpdateAudit(options, models, previousModels) {
        if (!options?.auditing)
            return;
        const previousById = new Map(previousModels.map((model) => [model.id, model]));
        for (const model of models) {
            this.registerAudit(types_1.AuditingSideEffectEvent.UPDATED, options, model, previousById.get(model.id) ?? {});
        }
    }
}
exports.DrizzleRepository = DrizzleRepository;
//# sourceMappingURL=drizzle.repository.js.map