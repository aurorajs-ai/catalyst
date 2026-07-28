"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MockRepository = void 0;
// Mock implementations deliberately match the async `IRepository` interface even when
// no `await` is needed inside the body.
/* eslint-disable @typescript-eslint/require-await */
const common_1 = require("@nestjs/common");
const domain_1 = require("../../../domain");
let MockRepository = class MockRepository {
    get collectionResponse() {
        // to match objects, the http output excludes undefined values
        return this.collectionSource.map((item) => domain_1.Obj.removeUndefined(item.toDTO()));
    }
    async paginate({ queryStatement = {}, constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, } = {}) {
        const offset = queryStatement.offset ? queryStatement.offset : 0;
        const limit = queryStatement.limit ? queryStatement.limit : this.collectionSource.length;
        return {
            total: this.collectionSource.length,
            count: this.collectionSource.length,
            rows: this.collectionSource.slice(offset, limit),
        };
    }
    async find({ queryStatement = {}, constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, } = {}) {
        // F5 D1: the DSL `where` is leaf-operator-shaped (`{ id: { eq: value } }`),
        // not the legacy Sequelize flat `{ id: value }` — read the `eq` leaf. Cast
        // to the field-where variant (`where` is also possibly the AND/OR/NOT
        // logical shape, which this mock does not need to support).
        const idFilter = queryStatement.where?.id;
        const aggregate = this.collectionSource.find((item) => item.id?.value === idFilter?.eq);
        return aggregate ?? null;
    }
    async findById(id, { constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, } = {}) {
        const aggregate = this.collectionSource.find((item) => item?.id?.value === id.value);
        if (!aggregate)
            return null;
        return aggregate;
    }
    async get({ queryStatement: _queryStatement = {}, constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, } = {}) {
        return this.collectionSource;
    }
    // done getRaw statement
    async getRaw({ rawSQL: _rawSQL = undefined, cQMetadata: _cQMetadata = undefined, } = {}) {
        return this.collectionSource;
    }
    async count({ queryStatement: _queryStatement = {}, constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, } = {}) {
        return this.collectionSource.length;
    }
    async max(column, { queryStatement: _queryStatement = {}, constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, } = {}) {
        return this.collectionSource.reduce((max, item) => (item[column] > max ? item[column] : max), 0);
    }
    async min(column, { queryStatement: _queryStatement = {}, constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, } = {}) {
        return this.collectionSource.reduce((min, item) => (item[column] < min ? item[column] : min), 0);
    }
    async sum(column, { queryStatement: _queryStatement = {}, constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, } = {}) {
        return this.collectionSource.reduce((sum, item) => sum + item[column], 0);
    }
    // ******************
    // ** side effects **
    // ******************
    async create(aggregate, { createOptions: _createOptions = undefined, dataFactory: _dataFactory = (aggregate) => aggregate.toDTO(), 
    // arguments to find object and check if object is duplicated
    finderQueryStatement: _finderQueryStatement = (aggregate) => ({
        where: { id: { eq: aggregate.id?.value } },
    }), } = {}) {
        if (this.collectionSource.find((item) => item.id?.value === aggregate.id?.value))
            throw new common_1.ConflictException(`Error to create ${this.aggregateName}, the id ${aggregate.id?.value} already exist in database`);
        // create deletedAt null
        aggregate.deletedAt = this.deletedAtInstance;
        this.collectionSource.push(aggregate);
    }
    async insert(_aggregates, { insertOptions: _insertOptions = undefined, dataFactory: _dataFactory = (aggregate) => aggregate.toDTO(), } = {}) {
        /**/
    }
    async updateById(aggregate, { updateByIdOptions: _updateByIdOptions = undefined, constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, dataFactory: _dataFactory = (aggregate) => aggregate.toDTO(), 
    // arguments to find object to update, with i18n we use langId and id relationship with parent entity
    findArguments: _findArguments = { id: aggregate.id?.value }, } = {}) {
        // check that aggregate exist
        await this.findById(aggregate.id);
        this.collectionSource.map((item) => {
            if (item.id?.value === aggregate.id?.value)
                return aggregate;
            return item;
        });
    }
    async update(_aggregate, { updateOptions = undefined, queryStatement = {}, constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, dataFactory: _dataFactory = (aggregate) => aggregate.toDTO(), } = {}) {
        // check allRows variable to allow update all rows
        if (!queryStatement || !queryStatement.where || updateOptions?.allRows)
            throw new common_1.BadRequestException('To update multiple records, you must define a where statement');
    }
    async updateAndIncrement(_aggregate, { updateAndIncrementOptions = undefined, queryStatement = {}, constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, dataFactory: _dataFactory = (aggregate) => aggregate.toDTO(), } = {}) {
        // check allRows variable to allow increment all rows
        if (!queryStatement || !queryStatement.where || updateAndIncrementOptions?.allRows)
            throw new common_1.BadRequestException('To update and increment multiple records, you must define a where statement');
    }
    async upsert(_aggregate, { upsertOptions: _upsertOptions = undefined, dataFactory: _dataFactory = (aggregate) => aggregate.toDTO(), } = {}) {
        /**/
    }
    async deleteById(id, { constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, deleteOptions: _deleteOptions = undefined, } = {}) {
        // check that aggregate exist
        await this.findById(id);
        this.collectionSource.filter((item) => item?.id?.value !== id.value);
    }
    async delete({ queryStatement = {}, constraint: _constraint = {}, cQMetadata: _cQMetadata = undefined, deleteOptions = undefined, } = {}) {
        if (!Array.isArray(queryStatement) || queryStatement.length === 0 || deleteOptions?.allRows)
            throw new common_1.BadRequestException('To delete multiple records, you must define a query statement');
    }
};
exports.MockRepository = MockRepository;
exports.MockRepository = MockRepository = __decorate([
    (0, common_1.Injectable)()
], MockRepository);
//# sourceMappingURL=mock.repository.js.map