jest.mock('@aurorajs.dev/core-common', () => ({
  Obj: {
    removeUndefined: jest.fn((obj: Record<string, any>) => {
      const result: Record<string, any> = {};
      for (const [key, value] of Object.entries(obj)) {
        if (value !== undefined) result[key] = value;
      }
      return result;
    }),
  },
}));

jest.mock('../..', () => ({
  setSequelizeIncrementFunction: jest.fn((payload: Record<string, any>) => payload),
}));

import { Obj } from '@aurorajs.dev/core-common';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { setSequelizeIncrementFunction } from '../..';
import { SequelizeCatalystRepository } from './sequelize-catalyst.repository';

// ────────────────────────────────────────────────────────────────────
// Concrete subclass to test the abstract class
// ────────────────────────────────────────────────────────────────────
interface MockModel {
  id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
}

type MockAggregate = Record<string, any>;

class TestRepository extends SequelizeCatalystRepository<MockModel, MockAggregate> {}

// ────────────────────────────────────────────────────────────────────
// Type-level fixtures — masked-field create input (task 1.2 / 1.3)
//
// Mirrors the OAuthApplication masked-field pattern:
//   - ReadType:    secret is OPTIONAL (masked on read)
//   - CreateInput: secret is REQUIRED (must be provided on write)
//
// On the OLD single-generic signature <ModelClass, Aggregate>, overriding
// createdAggregateHook(aggregate: AppCreateInput, ...) triggers TS2416
// because AppCreateInput is not assignable to AppReadType in either direction:
//   AppReadType → AppCreateInput fails (secret?: string ≠ secret: string)
//   AppCreateInput → AppReadType  fails (no rowId on CreateInput)
// ────────────────────────────────────────────────────────────────────

/** Read type — secret is optional because it is masked on read */
interface AppReadType {
  id: string;
  rowId: number;
  name: string;
  secret?: string;
  clientIds?: string[];
}

/** Create input — secret is REQUIRED (must be provided on write) */
interface AppCreateInput {
  id: string;
  name: string;
  secret: string;
  clientIds: string[];
}

/** Update-by-id input */
interface AppUpdateByIdInput {
  id: string;
  name?: string;
  secret?: string;
}

/** Bulk update input */
interface AppUpdateInput {
  id: string;
  name?: string;
}

// ── Task 1.2 RED: five-generic form with masked-field create input ──
// On the OLD signature this class triggers TS2416 because
// createdAggregateHook overrides with AppCreateInput but the base
// declares (aggregate: Aggregate) where Aggregate = AppReadType —
// the two types are not mutually assignable.
//
// On the NEW five-generic signature this resolves cleanly because
// the base declares (aggregate: CreateInput) and the override provides
// the exact same type.
class AppRepository extends SequelizeCatalystRepository<
  MockModel,
  AppReadType,
  AppCreateInput,
  AppUpdateByIdInput,
  AppUpdateInput
> {
  override async createdAggregateHook(aggregate: AppCreateInput): Promise<void> {
    // access required field — this must be typed as AppCreateInput, not AppReadType
    void aggregate.secret;
    void aggregate.clientIds;
  }

  override async insertedAggregateHook(aggregates: AppCreateInput[]): Promise<void> {
    void aggregates[0]?.secret;
  }

  override async upsertedAggregateHook(aggregate: AppCreateInput): Promise<void> {
    void aggregate.secret;
  }

  override async updatedByIdAggregateHook(aggregate: AppUpdateByIdInput): Promise<void> {
    void aggregate.id;
  }

  override async updatedAggregateHook(aggregate: AppUpdateInput): Promise<void> {
    void aggregate.id;
  }

  override async updateAndIncrementAggregateHook(aggregate: AppUpdateInput): Promise<void> {
    void aggregate.id;
  }
}

// ── Task 1.3 RED (backward-compat guard): two-arg form still resolves ──
// A subclass with only two type arguments (the current pattern for all
// generated repositories) MUST compile — generics 3/4/5 default to Aggregate.
// This class must NEVER fail even on the old signature.
class LegacyRepository extends SequelizeCatalystRepository<MockModel, MockAggregate> {
  override async createdAggregateHook(aggregate: MockAggregate): Promise<void> {
    void aggregate;
  }
}

// ────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────
const createMockRepository = () => ({
  count: jest.fn(),
  findAndCountAll: jest.fn(),
  findOne: jest.fn(),
  findAll: jest.fn(),
  create: jest.fn(),
  bulkCreate: jest.fn(),
  update: jest.fn(),
  upsert: jest.fn(),
  destroy: jest.fn(),
  max: jest.fn(),
  min: jest.fn(),
  sum: jest.fn(),
  getAttributes: jest.fn().mockReturnValue({
    id: {},
    name: {},
    createdAt: {},
    updatedAt: {},
  }),
  sequelize: {
    query: jest.fn(),
  },
});

const createMockCriteria = () => ({
  implements: jest.fn((queryStatement: any, _handlerMeta?: any) => queryStatement ?? {}),
  mergeQueryConstraintStatement: jest.fn((query: any, constraint: any) => ({
    ...query,
    ...constraint,
  })),
});

const createRepo = () => {
  const repo = new TestRepository();
  const mockRepository = createMockRepository();
  const mockCriteria = createMockCriteria();
  repo.repository = mockRepository;
  repo.criteria = mockCriteria as any;
  repo.aggregateName = 'TestAggregate';
  repo.auditingRunner = { create: jest.fn() } as any;
  return { repo, mockRepository, mockCriteria };
};

const aggregate: MockAggregate = { id: 'abc-123', name: 'Test' };

// ────────────────────────────────────────────────────────────────────
// Tests
// ────────────────────────────────────────────────────────────────────
describe('SequelizeCatalystRepository', () => {
  let repo: TestRepository;
  let mockRepository: ReturnType<typeof createMockRepository>;
  let mockCriteria: ReturnType<typeof createMockCriteria>;

  beforeEach(() => {
    jest.clearAllMocks();
    ({ repo, mockRepository, mockCriteria } = createRepo());
  });

  // ──────────────── paginate ────────────────
  describe('paginate', () => {
    test('should return pagination with total, count and rows', async () => {
      mockRepository.count.mockResolvedValue(42);
      mockRepository.findAndCountAll.mockResolvedValue({
        count: 10,
        rows: [{ id: '1' }],
      });

      const result = await repo.paginate({
        queryStatement: { offset: 0, limit: 10 },
        constraint: { where: { name: 'Test' } },
      });

      expect(result).toEqual({ total: 42, count: 10, rows: [{ id: '1' }] });
      expect(mockRepository.count).toHaveBeenCalledTimes(1);
      expect(mockRepository.findAndCountAll).toHaveBeenCalledTimes(1);
    });

    test('should remove attributes before counting', async () => {
      mockRepository.count.mockResolvedValue(5);
      mockRepository.findAndCountAll.mockResolvedValue({ count: 5, rows: [] });

      await repo.paginate({
        constraint: { where: {}, attributes: ['id', 'name'] },
      });

      // the count call should not receive attributes
      const countArg = mockCriteria.implements.mock.calls[0][0];
      expect(countArg).not.toHaveProperty('attributes');
    });

    test('should work with default empty arguments', async () => {
      mockRepository.count.mockResolvedValue(0);
      mockRepository.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });

      const result = await repo.paginate();

      expect(result).toEqual({ total: 0, count: 0, rows: [] });
    });

    test('should pass repositoryOptions from handlerMeta', async () => {
      mockRepository.count.mockResolvedValue(1);
      mockRepository.findAndCountAll.mockResolvedValue({ count: 1, rows: [{ id: '1' }] });

      await repo.paginate({
        handlerMeta: { repositoryOptions: { transaction: 'tx' } as any },
      });

      expect(mockRepository.count).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ transaction: 'tx' }),
      );
    });
  });

  // ──────────────── find ────────────────
  describe('find', () => {
    test('should return model when found', async () => {
      const model = { id: '1', name: 'Found' };
      mockRepository.findOne.mockResolvedValue(model);

      const result = await repo.find({ queryStatement: { where: { id: '1' } } });

      expect(result).toBe(model);
    });

    test('should return null when not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await repo.find({ queryStatement: { where: { id: 'nope' } } });

      expect(result).toBeNull();
    });

    test('should work with default empty arguments', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await repo.find();

      expect(result).toBeNull();
    });

    test('should merge queryStatement and constraint', async () => {
      mockRepository.findOne.mockResolvedValue({ id: '1' });

      await repo.find({
        queryStatement: { where: { id: '1' } },
        constraint: { where: { tenantId: 't1' } },
      });

      expect(mockCriteria.mergeQueryConstraintStatement).toHaveBeenCalledWith(
        { where: { id: '1' } },
        { where: { tenantId: 't1' } },
      );
    });
  });

  // ──────────────── findById ────────────────
  describe('findById', () => {
    test('should find by id string', async () => {
      const model = { id: 'abc', name: 'X' };
      mockRepository.findOne.mockResolvedValue(model);

      const result = await repo.findById('abc');

      expect(result).toBe(model);
      expect(mockCriteria.mergeQueryConstraintStatement).toHaveBeenCalledWith(
        { where: { id: 'abc' } },
        {},
      );
    });

    test('should use findArguments when id is undefined', async () => {
      const model = { id: 'comp', name: 'Composite' };
      mockRepository.findOne.mockResolvedValue(model);

      const result = await repo.findById(undefined, {
        findArguments: { key1: 'v1', key2: 'v2' },
      });

      expect(result).toBe(model);
      expect(mockCriteria.mergeQueryConstraintStatement).toHaveBeenCalledWith(
        { where: { key1: 'v1', key2: 'v2' } },
        {},
      );
    });

    test('should return null when not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await repo.findById('missing');

      expect(result).toBeNull();
    });
  });

  // ──────────────── get ────────────────
  describe('get', () => {
    test('should return array of models', async () => {
      const models = [{ id: '1' }, { id: '2' }];
      mockRepository.findAll.mockResolvedValue(models);

      const result = await repo.get({ queryStatement: { where: {} } });

      expect(result).toBe(models);
    });

    test('should return empty array when no records', async () => {
      mockRepository.findAll.mockResolvedValue([]);

      const result = await repo.get();

      expect(result).toEqual([]);
    });
  });

  // ──────────────── getRaw ────────────────
  describe('getRaw', () => {
    test('should execute raw SQL query', async () => {
      const rows = [{ id: '1', name: 'Raw' }];
      mockRepository.sequelize.query.mockResolvedValue(rows);

      const result = await repo.getRaw({ rawSQL: 'SELECT * FROM test' });

      expect(result).toBe(rows);
      expect(mockRepository.sequelize.query).toHaveBeenCalledWith(
        'SELECT * FROM test',
        expect.objectContaining({ type: 'SELECT' }),
      );
    });

    test('should pass repositoryOptions from handlerMeta', async () => {
      mockRepository.sequelize.query.mockResolvedValue([]);

      await repo.getRaw({
        rawSQL: 'SELECT 1',
        handlerMeta: { repositoryOptions: { logging: true } as any },
      });

      expect(mockRepository.sequelize.query).toHaveBeenCalledWith(
        'SELECT 1',
        expect.objectContaining({ logging: true, type: 'SELECT' }),
      );
    });

    test('should work with default empty arguments', async () => {
      mockRepository.sequelize.query.mockResolvedValue([]);

      const result = await repo.getRaw();

      expect(result).toEqual([]);
      expect(mockRepository.sequelize.query).toHaveBeenCalledWith(
        undefined,
        expect.objectContaining({ type: 'SELECT' }),
      );
    });
  });

  // ──────────────── count ────────────────
  describe('count', () => {
    test('should return count', async () => {
      mockRepository.count.mockResolvedValue(7);

      const result = await repo.count({ queryStatement: { where: {} } });

      expect(result).toBe(7);
    });

    test('should work with default arguments', async () => {
      mockRepository.count.mockResolvedValue(0);

      const result = await repo.count();

      expect(result).toBe(0);
    });
  });

  // ──────────────── max ────────────────
  describe('max', () => {
    test('should return max value for column', async () => {
      mockRepository.max.mockResolvedValue(100);

      const result = await repo.max('price');

      expect(result).toBe(100);
      expect(mockRepository.max).toHaveBeenCalledWith('price', expect.anything(), undefined);
    });
  });

  // ──────────────── min ────────────────
  describe('min', () => {
    test('should return min value for column', async () => {
      mockRepository.min.mockResolvedValue(1);

      const result = await repo.min('price');

      expect(result).toBe(1);
      expect(mockRepository.min).toHaveBeenCalledWith('price', expect.anything(), undefined);
    });
  });

  // ──────────────── sum ────────────────
  describe('sum', () => {
    test('should return sum value for column', async () => {
      mockRepository.sum.mockResolvedValue(500);

      const result = await repo.sum('amount');

      expect(result).toBe(500);
      expect(mockRepository.sum).toHaveBeenCalledWith('amount', expect.anything(), undefined);
    });
  });

  // ──────────────── create ────────────────
  describe('create', () => {
    test('should create aggregate when id does not exist', async () => {
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue({ id: 'abc-123' });

      await repo.create(aggregate);

      expect(mockRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'abc-123',
          name: 'Test',
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
        }),
        undefined,
      );
    });

    test('should throw ConflictException when id already exists', async () => {
      mockRepository.findOne.mockResolvedValue({ id: 'abc-123' });

      await expect(repo.create(aggregate)).rejects.toThrow(ConflictException);
    });

    test('should throw ConflictException on repository error', async () => {
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockRejectedValue(new Error('DB error'));

      await expect(repo.create(aggregate)).rejects.toThrow(ConflictException);
    });

    test('should use custom dataFactory', async () => {
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue({});

      const dataFactory = (agg: MockAggregate) => ({ id: agg.id, custom: true });

      await repo.create(aggregate, { dataFactory });

      expect(mockRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'abc-123', custom: true }),
        undefined,
      );
    });

    test('should use custom finderQueryStatement', async () => {
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue({});

      const finderQueryStatement = (agg: MockAggregate) => ({
        where: { name: agg.name },
      });

      await repo.create(aggregate, { finderQueryStatement });

      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { name: 'Test' } });
    });

    test('should set auditingRunner on createOptions when auditing is present', async () => {
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue({});

      const createOptions: any = { auditing: {} };
      await repo.create(aggregate, { createOptions });

      expect(createOptions.auditing.auditingRunner).toBe(repo.auditingRunner);
    });

    test('should call createdAggregateHook after creation', async () => {
      mockRepository.findOne.mockResolvedValue(null);
      const createdModel = { id: 'abc-123' };
      mockRepository.create.mockResolvedValue(createdModel);

      const hookSpy = jest.spyOn(repo, 'createdAggregateHook').mockResolvedValue();

      await repo.create(aggregate);

      expect(hookSpy).toHaveBeenCalledWith(aggregate, createdModel, undefined);
    });
  });

  // ──────────────── insert ────────────────
  describe('insert', () => {
    test('should bulk create aggregates', async () => {
      mockRepository.bulkCreate.mockResolvedValue([]);

      const items = [
        { id: '1', name: 'A' },
        { id: '2', name: 'B' },
      ];

      await repo.insert(items);

      expect(mockRepository.bulkCreate).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ id: '1', name: 'A', createdAt: expect.any(String) }),
          expect.objectContaining({ id: '2', name: 'B', createdAt: expect.any(String) }),
        ]),
        undefined,
      );
    });

    test('should use custom dataFactory', async () => {
      mockRepository.bulkCreate.mockResolvedValue([]);

      const dataFactory = (agg: MockAggregate) => ({ id: agg.id, mapped: true });

      await repo.insert([aggregate], { dataFactory });

      expect(mockRepository.bulkCreate).toHaveBeenCalledWith(
        [expect.objectContaining({ id: 'abc-123', mapped: true })],
        undefined,
      );
    });

    test('should set auditingRunner on insertOptions when auditing is present', async () => {
      mockRepository.bulkCreate.mockResolvedValue([]);

      const insertOptions: any = { auditing: {} };
      await repo.insert([aggregate], { insertOptions });

      expect(insertOptions.auditing.auditingRunner).toBe(repo.auditingRunner);
    });

    test('should call insertedAggregateHook after insert', async () => {
      mockRepository.bulkCreate.mockResolvedValue([]);

      const hookSpy = jest.spyOn(repo, 'insertedAggregateHook').mockResolvedValue();
      const items = [aggregate];

      await repo.insert(items);

      expect(hookSpy).toHaveBeenCalledWith(items, undefined);
    });
  });

  // ──────────────── updateById ────────────────
  describe('updateById', () => {
    test('should update existing aggregate', async () => {
      const modelInDB = { update: jest.fn().mockResolvedValue({}) };
      mockRepository.findOne.mockResolvedValue(modelInDB);

      await repo.updateById(aggregate);

      expect(Obj.removeUndefined).toHaveBeenCalled();
      expect(modelInDB.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'abc-123', name: 'Test', updatedAt: expect.any(String) }),
        undefined,
      );
    });

    test('should throw NotFoundException when aggregate not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(repo.updateById(aggregate)).rejects.toThrow(NotFoundException);
    });

    test('should use custom findArguments', async () => {
      const modelInDB = { update: jest.fn().mockResolvedValue({}) };
      mockRepository.findOne.mockResolvedValue(modelInDB);

      await repo.updateById(aggregate, {
        findArguments: { key1: 'v1', key2: 'v2' },
      });

      expect(mockCriteria.mergeQueryConstraintStatement).toHaveBeenCalledWith(
        { where: { key1: 'v1', key2: 'v2' } },
        {},
      );
    });

    test('should set auditingRunner on updateByIdOptions when auditing is present', async () => {
      const modelInDB = { update: jest.fn().mockResolvedValue({}) };
      mockRepository.findOne.mockResolvedValue(modelInDB);

      const updateByIdOptions: any = { auditing: {} };
      await repo.updateById(aggregate, { updateByIdOptions });

      expect(updateByIdOptions.auditing.auditingRunner).toBe(repo.auditingRunner);
    });

    test('should call updatedByIdAggregateHook after update', async () => {
      const updatedModel = { id: 'abc-123' };
      const modelInDB = { update: jest.fn().mockResolvedValue(updatedModel) };
      mockRepository.findOne.mockResolvedValue(modelInDB);

      const hookSpy = jest.spyOn(repo, 'updatedByIdAggregateHook').mockResolvedValue();

      await repo.updateById(aggregate);

      expect(hookSpy).toHaveBeenCalledWith(aggregate, updatedModel, undefined);
    });
  });

  // ──────────────── update ────────────────
  describe('update', () => {
    test('should update with where clause', async () => {
      mockRepository.update.mockResolvedValue([1]);

      await repo.update(aggregate, {
        queryStatement: { where: { id: 'abc-123' } },
      });

      expect(Obj.removeUndefined).toHaveBeenCalled();
      expect(mockRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'abc-123', name: 'Test', updatedAt: expect.any(String) }),
        expect.anything(),
      );
    });

    test('should throw BadRequestException when no where clause', async () => {
      await expect(repo.update(aggregate, { queryStatement: {} })).rejects.toThrow(
        BadRequestException,
      );
    });

    test('should throw BadRequestException when queryStatement is undefined-like', async () => {
      await expect(repo.update(aggregate)).rejects.toThrow(BadRequestException);
    });

    test('should set auditingRunner on updateOptions when auditing is present', async () => {
      mockRepository.update.mockResolvedValue([1]);

      const updateOptions: any = { auditing: {} };
      await repo.update(aggregate, {
        queryStatement: { where: { id: '1' } },
        updateOptions,
      });

      expect(updateOptions.auditing.auditingRunner).toBe(repo.auditingRunner);
    });

    test('should call updatedAggregateHook after update', async () => {
      const updateResult = [1];
      mockRepository.update.mockResolvedValue(updateResult);

      const hookSpy = jest.spyOn(repo, 'updatedAggregateHook').mockResolvedValue();

      await repo.update(aggregate, {
        queryStatement: { where: { id: '1' } },
      });

      expect(hookSpy).toHaveBeenCalledWith(aggregate, updateResult, undefined);
    });
  });

  // ──────────────── updateAndIncrement ────────────────
  describe('updateAndIncrement', () => {
    test('should update with increment function applied', async () => {
      mockRepository.update.mockResolvedValue([1]);

      await repo.updateAndIncrement(aggregate, {
        queryStatement: { where: { id: 'abc-123' } },
      });

      expect(setSequelizeIncrementFunction).toHaveBeenCalled();
      expect(mockRepository.update).toHaveBeenCalled();
    });

    test('should throw BadRequestException when no where clause', async () => {
      await expect(repo.updateAndIncrement(aggregate, { queryStatement: {} })).rejects.toThrow(
        BadRequestException,
      );
    });

    test('should throw BadRequestException when queryStatement is undefined-like', async () => {
      await expect(repo.updateAndIncrement(aggregate)).rejects.toThrow(BadRequestException);
    });

    test('should set auditingRunner on updateAndIncrementOptions when auditing is present', async () => {
      mockRepository.update.mockResolvedValue([1]);

      const updateAndIncrementOptions: any = { auditing: {} };
      await repo.updateAndIncrement(aggregate, {
        queryStatement: { where: { id: '1' } },
        updateAndIncrementOptions,
      });

      expect(updateAndIncrementOptions.auditing.auditingRunner).toBe(repo.auditingRunner);
    });

    test('should call updateAndIncrementAggregateHook after update', async () => {
      const updateResult = [1];
      mockRepository.update.mockResolvedValue(updateResult);

      const hookSpy = jest.spyOn(repo, 'updateAndIncrementAggregateHook').mockResolvedValue();

      await repo.updateAndIncrement(aggregate, {
        queryStatement: { where: { id: '1' } },
      });

      expect(hookSpy).toHaveBeenCalledWith(aggregate, updateResult, undefined);
    });
  });

  // ──────────────── upsert ────────────────
  describe('upsert', () => {
    test('should upsert aggregate', async () => {
      mockRepository.upsert.mockResolvedValue([{}, true]);

      await repo.upsert(aggregate);

      expect(mockRepository.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'abc-123',
          name: 'Test',
          updatedAt: expect.any(String),
        }),
        undefined,
      );
    });

    test('should set auditingRunner on upsertOptions when auditing is present', async () => {
      mockRepository.upsert.mockResolvedValue([{}, true]);

      const upsertOptions: any = { auditing: {} };
      await repo.upsert(aggregate, { upsertOptions });

      expect(upsertOptions.auditing.auditingRunner).toBe(repo.auditingRunner);
    });

    test('should use custom dataFactory', async () => {
      mockRepository.upsert.mockResolvedValue([{}, true]);

      const dataFactory = (agg: MockAggregate) => ({ id: agg.id, upserted: true });

      await repo.upsert(aggregate, { dataFactory });

      expect(mockRepository.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'abc-123', upserted: true }),
        undefined,
      );
    });

    test('should call upsertedAggregateHook after upsert', async () => {
      mockRepository.upsert.mockResolvedValue([{}, true]);

      const hookSpy = jest.spyOn(repo, 'upsertedAggregateHook').mockResolvedValue();

      await repo.upsert(aggregate);

      expect(hookSpy).toHaveBeenCalledWith(aggregate, undefined);
    });
  });

  // ──────────────── deleteById ────────────────
  describe('deleteById', () => {
    test('should delete existing aggregate by id', async () => {
      const model = { destroy: jest.fn().mockResolvedValue(undefined) };
      mockRepository.findOne.mockResolvedValue(model);

      await repo.deleteById('abc-123');

      expect(model.destroy).toHaveBeenCalledWith(undefined);
    });

    test('should throw NotFoundException when aggregate not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(repo.deleteById('missing')).rejects.toThrow(NotFoundException);
    });

    test('should use findArguments when id is undefined', async () => {
      const model = { destroy: jest.fn().mockResolvedValue(undefined) };
      mockRepository.findOne.mockResolvedValue(model);

      await repo.deleteById(undefined, {
        findArguments: { key1: 'v1', key2: 'v2' },
      });

      expect(mockCriteria.mergeQueryConstraintStatement).toHaveBeenCalledWith(
        { where: { key1: 'v1', key2: 'v2' } },
        {},
      );
      expect(model.destroy).toHaveBeenCalled();
    });

    test('should set auditingRunner on deleteOptions when auditing is present', async () => {
      const model = { destroy: jest.fn().mockResolvedValue(undefined) };
      mockRepository.findOne.mockResolvedValue(model);

      const deleteOptions: any = { auditing: {} };
      await repo.deleteById('abc-123', { deleteOptions });

      expect(deleteOptions.auditing.auditingRunner).toBe(repo.auditingRunner);
    });
  });

  // ──────────────── delete ────────────────
  describe('delete', () => {
    test('should delete with where clause', async () => {
      mockRepository.destroy.mockResolvedValue(1);

      await repo.delete({ queryStatement: { where: { id: '1' } } });

      expect(mockRepository.destroy).toHaveBeenCalled();
    });

    test('should throw BadRequestException when no where clause', async () => {
      await expect(repo.delete({ queryStatement: {} })).rejects.toThrow(BadRequestException);
    });

    test('should throw BadRequestException with default arguments', async () => {
      await expect(repo.delete()).rejects.toThrow(BadRequestException);
    });

    test('should set auditingRunner on deleteOptions when auditing is present', async () => {
      mockRepository.destroy.mockResolvedValue(1);

      const deleteOptions: any = { auditing: {} };
      await repo.delete({
        queryStatement: { where: { id: '1' } },
        deleteOptions,
      });

      expect(deleteOptions.auditing.auditingRunner).toBe(repo.auditingRunner);
    });
  });

  // ──────────────── stampTimestamps (via public methods) ────────────────
  describe('stampTimestamps', () => {
    test('should set createdAt and updatedAt on create', async () => {
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue({});

      await repo.create({ id: '1', name: 'Stamp' });

      const createArg = mockRepository.create.mock.calls[0][0];
      expect(createArg.createdAt).toBeDefined();
      expect(createArg.updatedAt).toBeDefined();
    });

    test('should set only updatedAt on update', async () => {
      const modelInDB = { update: jest.fn().mockResolvedValue({}) };
      mockRepository.findOne.mockResolvedValue(modelInDB);

      await repo.updateById({ id: '1', name: 'Stamp' });

      const updateArg = modelInDB.update.mock.calls[0][0];
      expect(updateArg.updatedAt).toBeDefined();
      // createdAt should not be set on update
      expect(updateArg).not.toHaveProperty('createdAt');
    });

    test('should not set createdAt on upsert when already provided', async () => {
      mockRepository.upsert.mockResolvedValue([{}, true]);

      const existingCreatedAt = '2024-01-01T00:00:00.000Z';
      await repo.upsert({ id: '1', name: 'Stamp', createdAt: existingCreatedAt });

      const upsertArg = mockRepository.upsert.mock.calls[0][0];
      expect(upsertArg.createdAt).toBe(existingCreatedAt);
      expect(upsertArg.updatedAt).toBeDefined();
    });

    test('should set createdAt on upsert when not provided', async () => {
      mockRepository.upsert.mockResolvedValue([{}, true]);

      await repo.upsert({ id: '1', name: 'Stamp' });

      const upsertArg = mockRepository.upsert.mock.calls[0][0];
      expect(upsertArg.createdAt).toBeDefined();
      expect(upsertArg.updatedAt).toBeDefined();
    });

    test('should not stamp timestamps when model has no timestamp columns', async () => {
      mockRepository.getAttributes.mockReturnValue({ id: {}, name: {} });
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue({});

      await repo.create({ id: '1', name: 'NoTimestamps' });

      const createArg = mockRepository.create.mock.calls[0][0];
      expect(createArg).not.toHaveProperty('createdAt');
      expect(createArg).not.toHaveProperty('updatedAt');
    });
  });

  // ──────────────── hook methods (default passthrough) ────────────────
  describe('hook methods', () => {
    test('countStatementPaginateHook should passthrough', () => {
      const qs = { where: {} };
      const hm = { timezone: 'UTC' };
      expect(repo.countStatementPaginateHook(qs, hm)).toEqual({
        queryStatement: qs,
        handlerMeta: hm,
      });
    });

    test('composeStatementPaginateHook should passthrough', () => {
      const qs = { where: {} };
      expect(repo.composeStatementPaginateHook(qs)).toEqual({
        queryStatement: qs,
        handlerMeta: undefined,
      });
    });

    test('composeStatementFindHook should passthrough', () => {
      const qs = { where: { id: '1' } };
      expect(repo.composeStatementFindHook(qs)).toEqual({
        queryStatement: qs,
        handlerMeta: undefined,
      });
    });

    test('composeStatementFindByIdHook should passthrough', () => {
      const qs = { where: { id: '1' } };
      expect(repo.composeStatementFindByIdHook(qs)).toEqual({
        queryStatement: qs,
        handlerMeta: undefined,
      });
    });

    test('composeStatementGetHook should passthrough', () => {
      const qs = { limit: 10 };
      expect(repo.composeStatementGetHook(qs)).toEqual({
        queryStatement: qs,
        handlerMeta: undefined,
      });
    });

    test('composeStatementGetRawHook should passthrough', () => {
      expect(repo.composeStatementGetRawHook('SELECT 1')).toBe('SELECT 1');
    });

    test('composeStatementCountHook should passthrough', () => {
      const qs = { where: {} };
      expect(repo.composeStatementCountHook(qs)).toEqual({
        queryStatement: qs,
        handlerMeta: undefined,
      });
    });

    test('composeStatementMaxHook should passthrough', () => {
      const qs = { where: {} };
      expect(repo.composeStatementMaxHook(qs)).toEqual({
        queryStatement: qs,
        handlerMeta: undefined,
      });
    });

    test('composeStatementMinHook should passthrough', () => {
      const qs = { where: {} };
      expect(repo.composeStatementMinHook(qs)).toEqual({
        queryStatement: qs,
        handlerMeta: undefined,
      });
    });

    test('composeStatementSumHook should passthrough', () => {
      const qs = { where: {} };
      expect(repo.composeStatementSumHook(qs)).toEqual({
        queryStatement: qs,
        handlerMeta: undefined,
      });
    });
  });

  // ──────────────────────────────────────────────────────────────────
  // Type-level generic contract tests (tasks 1.2 / 1.3)
  //
  // These tests have a dual purpose:
  //   1. Their mere presence as class declarations above causes ts-jest
  //      to type-check the fixture classes — TS2416 fires if the base
  //      class signature doesn't accept the five-generic form.
  //   2. The runtime assertions below confirm the fixture repositories
  //      are instantiable and callable — proving the new generics do
  //      not break runtime behavior.
  // ──────────────────────────────────────────────────────────────────
  describe('five-generic type contract', () => {
    const createAppRepo = () => {
      const appRepo = new AppRepository();
      appRepo.repository = createMockRepository();
      appRepo.criteria = createMockCriteria() as any;
      appRepo.aggregateName = 'App';
      appRepo.auditingRunner = { create: jest.fn() } as any;
      return appRepo;
    };

    test('AppRepository (masked-field) is instantiable with five generics', () => {
      const appRepo = createAppRepo();
      expect(appRepo).toBeInstanceOf(SequelizeCatalystRepository);
    });

    test('createdAggregateHook on AppRepository receives required secret field', async () => {
      const appRepo = createAppRepo();
      const createInput: AppCreateInput = {
        id: 'app-1',
        name: 'My App',
        secret: 's3cr3t',
        clientIds: ['c-1'],
      };
      // should resolve without error — the hook accepts AppCreateInput
      await expect(appRepo.createdAggregateHook(createInput)).resolves.toBeUndefined();
    });

    test('LegacyRepository (two-arg form) backward-compat: createdAggregateHook still works', async () => {
      const legacyRepo = new LegacyRepository();
      legacyRepo.repository = createMockRepository();
      legacyRepo.criteria = createMockCriteria() as any;
      legacyRepo.aggregateName = 'Legacy';
      legacyRepo.auditingRunner = { create: jest.fn() } as any;

      await expect(
        legacyRepo.createdAggregateHook({ id: '1', name: 'test' }),
      ).resolves.toBeUndefined();
    });
  });
});
