import { NotFoundException } from '@nestjs/common';
import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import {
  AuditingSideEffectEvent,
  REQUEST_CONTEXT_ACTOR_KIND,
  RequestContext,
  RequestContextNotOpenError,
} from '../../../../domain/index.js';
import { AuditingRecord } from '../../../../domain/persistence/index.js';
import { RepositoryAuditing } from '../drizzle-auditing-agent.js';
import { DrizzleCriteria } from '../drizzle.criteria.js';
import { INSERT_OUTCOME_FLAG } from './drizzle-base.repository.js';
import { DrizzleCatalystRepository } from './drizzle-catalyst.repository.js';
import { DrizzleRepository } from './drizzle.repository.js';

const items = pgTable('items', {
  id: uuid('id').primaryKey(),
  name: text('name'),
  secret: text('secret'),
  createdAt: timestamp('created_at'),
  updatedAt: timestamp('updated_at'),
});

const ID_A = '11111111-1111-4111-8111-111111111111';
const ID_B = '22222222-2222-4222-8222-222222222222';

const CONTEXT_SEED = {
  correlationId: 'corr-1',
  actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, id: 'acc-1' },
  impersonatedBy: null,
  tenants: ['t-1'],
};

class CatalystItems extends DrizzleCatalystRepository<{ id: string }> {}
class AggregateItems extends DrizzleRepository<object, any> {}

/** Stands for a generated parent whose `*AggregateHook` records the links of an audited pivot. */
class ParentOfAuditedPivot extends CatalystItems {
  linkHook(
    pivot: Parameters<CatalystItems['recordPivotLinks']>[0],
    event: AuditingSideEffectEvent.BULK_CREATED | AuditingSideEffectEvent.BULK_DELETED,
    links: Record<string, unknown>[],
    options?: Record<string, unknown>,
  ): Promise<void> {
    return this.recordPivotLinks(pivot, event, links, options);
  }
}

/** A connection fake that records, per label, which verbs ran on it. */
function createConnection(label: string, log: string[], readRows: unknown[], writeRows: unknown[]) {
  const thenable = (result: unknown) => {
    const builder: any = {
      from: () => builder,
      where: () => builder,
      orderBy: () => builder,
      limit: () => builder,
      offset: () => builder,
      values: () => builder,
      set: () => builder,
      onConflictDoUpdate: () => builder,
      onConflictDoNothing: () => builder,
      returning: () => builder,
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(result).then(resolve, reject),
    };
    return builder;
  };
  const verb = (name: string, result: unknown) =>
    vi.fn(() => {
      log.push(`${label}:${name}`);
      return thenable(result);
    });
  return {
    query: {},
    $count: vi.fn(),
    select: verb('select', readRows),
    insert: verb('insert', writeRows),
    update: verb('update', writeRows),
    delete: verb('delete', writeRows),
  };
}

function createHarness({
  audited = true,
  auditedPivots = false,
  readRows = [] as unknown[],
  writeRows = [] as unknown[],
  writerFails = false,
} = {}) {
  const log: string[] = [];
  const state = { rolledBack: false, transactionsOpened: 0 };
  const written: { records: AuditingRecord[]; transaction: unknown }[] = [];

  const tx: any = createConnection('tx', log, readRows, writeRows);
  tx.transaction = vi.fn(); // a savepoint: must never be used
  const db: any = createConnection('db', log, readRows, writeRows);
  db.transaction = vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => {
    state.transactionsOpened++;
    log.push('db:transaction');
    try {
      return await callback(tx);
    } catch (error) {
      state.rolledBack = true;
      throw error;
    }
  });

  const auditing: RepositoryAuditing = {
    writer: {
      write: vi.fn(async (records, options) => {
        log.push(`writer:${options.transaction === tx ? 'tx' : 'other'}`);
        if (writerFails) throw new Error('audit insert failed');
        written.push({ records, transaction: options.transaction });
      }),
    },
    excludedFields: [],
    maskedFields: ['secret'],
  };

  const make = <T extends DrizzleCatalystRepository<any> | DrizzleRepository<any, any>>(
    Repository: new () => T,
  ): T => {
    const repo = new Repository();
    Object.assign(repo, {
      db,
      table: items,
      queryKey: 'items',
      criteria: new DrizzleCriteria(),
      aggregateName: 'Item',
      mapper: {
        mapModelToAggregate: (model: unknown) => model,
        mapModelsToAggregates: (models: unknown[]) => models,
      },
    });
    if (audited) (repo as any).auditing = auditing;
    if (auditedPivots) (repo as any).hasAuditedPivots = true;
    return repo;
  };

  return {
    catalyst: make(CatalystItems),
    parent: make(ParentOfAuditedPivot),
    aggregate: make(AggregateItems),
    db,
    tx,
    log,
    state,
    written,
  };
}

const inContext = <T>(fn: () => Promise<T>): Promise<T> => RequestContext.run(CONTEXT_SEED, fn);

describe('audited writes — transaction helper (DrizzleRepositoryBase)', () => {
  describe('caller transaction', () => {
    it('joins the caller transaction: no new transaction, no savepoint, everything on it', async () => {
      const { catalyst, db, tx, log, written } = createHarness({
        readRows: [{ id: ID_A, name: 'Old', secret: 's' }],
        writeRows: [{ id: ID_A, name: 'New', secret: 's' }],
      });
      const hook = vi.spyOn(catalyst, 'updatedByIdAggregateHook');

      await inContext(() =>
        catalyst.updateById(
          { id: ID_A, name: 'New' },
          { updateByIdOptions: { transaction: tx }, handlerMeta: { repositoryOptions: {} } },
        ),
      );

      expect(db.transaction).not.toHaveBeenCalled();
      expect(tx.transaction).not.toHaveBeenCalled();
      expect(log).toEqual(['tx:select', 'tx:update', 'writer:tx']);
      expect(written[0].records).toHaveLength(1);
      expect(hook.mock.calls[0][2]).toMatchObject({ transaction: tx });
    });
  });

  describe('no caller transaction', () => {
    it('opens one transaction and runs pre-read, write, hook and records on it', async () => {
      const { catalyst, db, tx, log, state, written } = createHarness({
        readRows: [{ id: ID_A, name: 'Old', secret: 's' }],
        writeRows: [{ id: ID_A, name: 'New', secret: 's' }],
      });
      const hook = vi.spyOn(catalyst, 'updatedByIdAggregateHook');

      await inContext(() => catalyst.updateById({ id: ID_A, name: 'New' }));

      expect(state.transactionsOpened).toBe(1);
      expect(log).toEqual(['db:transaction', 'tx:select', 'tx:update', 'writer:tx']);
      expect(db.select).not.toHaveBeenCalled();
      expect(db.update).not.toHaveBeenCalled();
      expect(hook.mock.calls[0][2]).toMatchObject({ transaction: tx });
      expect(written[0].transaction).toBe(tx);
    });

    it('create runs the duplicate check on the transaction too', async () => {
      const { catalyst, log } = createHarness({
        readRows: [],
        writeRows: [{ id: ID_A, name: 'Ana', secret: 's' }],
      });

      await inContext(() => catalyst.create({ id: ID_A, name: 'Ana' } as any));

      expect(log).toEqual(['db:transaction', 'tx:select', 'tx:insert', 'writer:tx']);
    });

    it('a writer failure rejects the write and rolls the transaction back', async () => {
      const { catalyst, state } = createHarness({
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
        writerFails: true,
      });
      const hook = vi.spyOn(catalyst, 'updatedByIdAggregateHook');

      await expect(inContext(() => catalyst.updateById({ id: ID_A, name: 'New' }))).rejects.toThrow(
        'audit insert failed',
      );

      expect(state.rolledBack).toBe(true);
      expect(hook).not.toHaveBeenCalled();
    });

    it('a failing hook rolls the transaction back and no later step runs', async () => {
      const { catalyst, state } = createHarness({
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });
      vi.spyOn(catalyst, 'updatedByIdAggregateHook').mockRejectedValue(new Error('link failed'));

      await expect(inContext(() => catalyst.updateById({ id: ID_A, name: 'New' }))).rejects.toThrow(
        'link failed',
      );

      expect(state.rolledBack).toBe(true);
    });
  });

  describe('repository without an audit declaration', () => {
    it('opens no transaction and writes no record', async () => {
      const { catalyst, db, log, written } = createHarness({
        audited: false,
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });

      await catalyst.updateById({ id: ID_A, name: 'New' });

      expect(db.transaction).not.toHaveBeenCalled();
      expect(log).toEqual(['db:select', 'db:update']);
      expect(written).toHaveLength(0);
    });

    it('needs no request context', async () => {
      const { catalyst } = createHarness({
        audited: false,
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });

      await expect(catalyst.updateById({ id: ID_A, name: 'New' })).resolves.toBeUndefined();
    });
  });

  describe('identity', () => {
    it('outside a request context fails before opening a transaction or touching the table', async () => {
      const { catalyst, db, log, written } = createHarness({
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });

      await expect(catalyst.updateById({ id: ID_A, name: 'New' })).rejects.toThrow(
        RequestContextNotOpenError,
      );

      expect(db.transaction).not.toHaveBeenCalled();
      expect(log).toEqual([]);
      expect(written).toHaveLength(0);
    });

    it('stamps the actor, tenants and correlation id of the context on the record', async () => {
      const { catalyst, written } = createHarness({
        writeRows: [{ id: ID_A, name: 'Ana', secret: 's' }],
      });

      await inContext(() => catalyst.create({ id: ID_A, name: 'Ana' } as any));

      expect(written[0].records[0]).toMatchObject({
        actorKind: 'account',
        actorId: 'acc-1',
        tenantIds: ['t-1'],
        correlationId: 'corr-1',
      });
    });
  });

  describe('events per write method (DrizzleCatalystRepository)', () => {
    it('create → CREATED, with the masked column masked', async () => {
      const { catalyst, written } = createHarness({
        writeRows: [{ id: ID_A, name: 'Ana', secret: 'plain' }],
      });

      await inContext(() => catalyst.create({ id: ID_A, name: 'Ana', secret: 'plain' } as any));

      expect(written[0].records[0]).toMatchObject({
        event: 'CREATED',
        newValue: { id: ID_A, name: 'Ana', secret: '[masked]' },
      });
    });

    it('insert → one BULK_CREATED record per row', async () => {
      const { catalyst, written } = createHarness({
        writeRows: [
          { id: ID_A, name: 'a' },
          { id: ID_B, name: 'b' },
        ],
      });

      await inContext(() =>
        catalyst.insert([
          { id: ID_A, name: 'a' },
          { id: ID_B, name: 'b' },
        ] as any),
      );

      expect(written[0].records.map((r) => [r.event, r.auditableId])).toEqual([
        ['BULK_CREATED', ID_A],
        ['BULK_CREATED', ID_B],
      ]);
    });

    describe('insert with a conflict target (ON CONFLICT DO UPDATE ... WHERE changed)', () => {
      const options = { insertOptions: { conflictTarget: 'id', conflictUpdateFields: ['name'] } };
      const rowsIn = [
        { id: ID_A, name: 'a' },
        { id: ID_B, name: 'b' },
      ];
      const returned = (id: string, name: string, inserted: boolean) => ({
        id,
        name,
        [INSERT_OUTCOME_FLAG]: inserted,
      });

      it('new rows → one BULK_CREATED per row', async () => {
        const { catalyst, written } = createHarness({
          writeRows: [returned(ID_A, 'a', true), returned(ID_B, 'b', true)],
        });

        await inContext(() => catalyst.insert(rowsIn as any, options));

        expect(written[0].records.map((r) => [r.event, r.auditableId])).toEqual([
          ['BULK_CREATED', ID_A],
          ['BULK_CREATED', ID_B],
        ]);
      });

      it('identical rows (the write returns nothing) → no audit record', async () => {
        const { catalyst, written } = createHarness({ writeRows: [] });

        await inContext(() => catalyst.insert(rowsIn as any, options));

        expect(written).toHaveLength(0);
      });

      it('one changed row → one UPSERTED for it, null oldValue, snapshot without the flag', async () => {
        const { catalyst, written } = createHarness({
          writeRows: [returned(ID_B, 'b2', false)],
        });

        await inContext(() => catalyst.insert(rowsIn as any, options));

        expect(written[0].records).toHaveLength(1);
        expect(written[0].records[0]).toMatchObject({
          event: 'UPSERTED',
          auditableId: ID_B,
          oldValue: null,
          newValue: { id: ID_B, name: 'b2' },
        });
        expect(written[0].records[0].newValue).not.toHaveProperty(INSERT_OUTCOME_FLAG);
      });

      it('mixed new + changed + unchanged → BULK_CREATED for new, UPSERTED for changed, none for unchanged', async () => {
        const ID_C = '33333333-3333-4333-8333-333333333333';
        const { catalyst, written } = createHarness({
          writeRows: [returned(ID_A, 'a', true), returned(ID_C, 'c2', false)],
        });

        await inContext(() =>
          catalyst.insert([...rowsIn, { id: ID_C, name: 'c2' }] as any, options),
        );

        expect(written.flatMap((w) => w.records).map((r) => [r.event, r.auditableId])).toEqual([
          ['BULK_CREATED', ID_A],
          ['UPSERTED', ID_C],
        ]);
      });
    });

    it('updateById → UPDATED with the delta against the pre-read row', async () => {
      const { catalyst, written } = createHarness({
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });

      await inContext(() => catalyst.updateById({ id: ID_A, name: 'New' }));

      expect(written[0].records[0]).toMatchObject({
        event: 'UPDATED',
        oldValue: { name: 'Old' },
        newValue: { name: 'New' },
      });
    });

    it('update → BULK_UPDATED per row, pre-read on the transaction', async () => {
      const { catalyst, log, written } = createHarness({
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });

      await inContext(() =>
        catalyst.update({ name: 'New' } as any, {
          queryStatement: { where: { id: { eq: ID_A } } },
        }),
      );

      expect(log).toEqual(['db:transaction', 'tx:select', 'tx:update', 'writer:tx']);
      expect(written[0].records[0]).toMatchObject({ event: 'BULK_UPDATED', auditableId: ID_A });
    });

    it('update pre-reads exactly the rows the UPDATE touches: only the where, never limit, order or relations', async () => {
      const { catalyst, written } = createHarness({
        readRows: [
          { id: ID_A, name: 'Old A' },
          { id: ID_B, name: 'Old B' },
        ],
        writeRows: [
          { id: ID_A, name: 'New' },
          { id: ID_B, name: 'New' },
        ],
      });
      const preRead = vi.spyOn(catalyst as any, 'executeFindMany');

      await inContext(() =>
        catalyst.update({ name: 'New' } as any, {
          queryStatement: {
            where: { name: { ne: 'x' } },
            limit: 1,
            order: [{ field: 'name', dir: 'asc' }],
          } as any,
        }),
      );

      expect(Object.keys(preRead.mock.calls[0][0] as object)).toEqual(['where']);
      expect(written[0].records.map((r) => r.auditableId)).toEqual([ID_A, ID_B]);
    });

    it('update throws and rolls back when an updated row has no previous row', async () => {
      const { catalyst, state, written } = createHarness({
        readRows: [],
        writeRows: [{ id: ID_A, name: 'New' }],
      });

      await expect(
        inContext(() =>
          catalyst.update({ name: 'New' } as any, {
            queryStatement: { where: { id: { eq: ID_A } } },
          }),
        ),
      ).rejects.toThrow(/no previous row/);

      expect(state.rolledBack).toBe(true);
      expect(written).toHaveLength(0);
    });

    it('updateAndIncrement → BULK_UPDATED per row', async () => {
      const { catalyst, written } = createHarness({
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });

      await inContext(() =>
        catalyst.updateAndIncrement({ name: 'New' } as any, {
          queryStatement: { where: { id: { eq: ID_A } } },
        }),
      );

      expect(written[0].records[0].event).toBe('BULK_UPDATED');
    });

    it('upsert → UPSERTED with a null oldValue', async () => {
      const { catalyst, written } = createHarness({
        writeRows: [{ id: ID_A, name: 'Ana' }],
      });

      await inContext(() => catalyst.upsert({ id: ID_A, name: 'Ana' } as any));

      expect(written[0].records[0]).toMatchObject({ event: 'UPSERTED', oldValue: null });
    });

    it('deleteById → DELETED carrying the row the DELETE returned, not the pre-read one', async () => {
      const { catalyst, written } = createHarness({
        readRows: [{ id: ID_A, name: 'pre-read' }],
        writeRows: [{ id: ID_A, name: 'returned' }],
      });

      await inContext(() => catalyst.deleteById(ID_A));

      expect(written[0].records[0]).toMatchObject({
        event: 'DELETED',
        oldValue: { id: ID_A, name: 'returned' },
        newValue: null,
      });
    });

    it('deleteById on an audited repository throws NotFound and rolls back when the DELETE returns no row', async () => {
      const { catalyst, state, written } = createHarness({
        readRows: [{ id: ID_A, name: 'Ana' }],
        writeRows: [],
      });

      await expect(inContext(() => catalyst.deleteById(ID_A))).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(state.rolledBack).toBe(true);
      expect(written).toHaveLength(0);
    });

    it('deleteById on a non-audited repository keeps its not-found semantics', async () => {
      const { catalyst } = createHarness({
        audited: false,
        readRows: [{ id: ID_A, name: 'Ana' }],
        writeRows: [],
      });

      await expect(catalyst.deleteById(ID_A)).resolves.toBeUndefined();
    });

    it('delete → one BULK_DELETED record per deleted row', async () => {
      const { catalyst, written } = createHarness({
        writeRows: [
          { id: ID_A, name: 'a' },
          { id: ID_B, name: 'b' },
        ],
      });

      await inContext(() => catalyst.delete({ queryStatement: { where: { name: { eq: 'x' } } } }));

      expect(written[0].records.map((r) => [r.event, r.auditableId])).toEqual([
        ['BULK_DELETED', ID_A],
        ['BULK_DELETED', ID_B],
      ]);
    });
  });

  describe('DrizzleRepository (aggregate flavor)', () => {
    const aggregateOf = (values: Record<string, unknown>) =>
      ({ id: { value: values.id }, toRepository: () => values }) as any;

    it('updateById joins one transaction for pre-read, write and records', async () => {
      const { aggregate, log, written } = createHarness({
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });

      await inContext(() => aggregate.updateById(aggregateOf({ id: ID_A, name: 'New' })));

      expect(log).toEqual(['db:transaction', 'tx:select', 'tx:update', 'writer:tx']);
      expect(written[0].records[0]).toMatchObject({ event: 'UPDATED' });
    });

    it('create reuses the caller transaction', async () => {
      const { aggregate, db, tx, log } = createHarness({
        readRows: [],
        writeRows: [{ id: ID_A, name: 'Ana' }],
      });

      await inContext(() =>
        aggregate.create(aggregateOf({ id: ID_A, name: 'Ana' }), {
          createOptions: { transaction: tx },
        }),
      );

      expect(db.transaction).not.toHaveBeenCalled();
      expect(log).toEqual(['tx:select', 'tx:insert', 'writer:tx']);
    });

    it('insert, upsert, update, updateAndIncrement, deleteById and delete each record on the transaction', async () => {
      const { aggregate, log } = createHarness({
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });
      const where = { queryStatement: { where: { id: { eq: ID_A } } } };
      const events: string[] = [];

      await inContext(async () => {
        await aggregate.insert([aggregateOf({ id: ID_A, name: 'New' })]);
        await aggregate.upsert(aggregateOf({ id: ID_A, name: 'New' }));
        await aggregate.update(aggregateOf({ id: ID_A, name: 'New' }), where);
        await aggregate.updateAndIncrement(aggregateOf({ id: ID_A, name: 'New' }), where);
        await aggregate.deleteById(ID_A);
        await aggregate.delete(where);
      });

      events.push(...log.filter((entry) => entry === 'writer:tx'));
      expect(log.filter((entry) => entry === 'db:transaction')).toHaveLength(6);
      expect(log.filter((entry) => entry.startsWith('db:') && entry !== 'db:transaction')).toEqual(
        [],
      );
      expect(events).toHaveLength(6);
    });
  });

  describe('relation links of an audited pivot (recordPivotLinks)', () => {
    const pivotConfig = (writer: RepositoryAuditing['writer']) => ({
      aggregateName: 'IamPermissionRole',
      columns: ['roleId', 'permissionId', 'note'],
      auditing: { writer, excludedFields: ['note'], maskedFields: [] } as RepositoryAuditing,
    });

    it('records the links on the transaction of the parent write, one record per link, under the pivot name', async () => {
      const { parent, written, tx } = createHarness({
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });
      const writer: RepositoryAuditing['writer'] = {
        write: vi.fn(async (records, options) => {
          written.push({ records, transaction: options.transaction });
        }),
      };
      vi.spyOn(parent, 'updatedByIdAggregateHook').mockImplementation(
        async (_aggregate, _model, options) => {
          await parent.linkHook(
            pivotConfig(writer),
            AuditingSideEffectEvent.BULK_DELETED,
            [{ roleId: ID_A, permissionId: 'p1', note: 'drop me' }],
            options,
          );
          await parent.linkHook(
            pivotConfig(writer),
            AuditingSideEffectEvent.BULK_CREATED,
            [{ roleId: ID_A, permissionId: 'p3' }],
            options,
          );
        },
      );

      await inContext(() => parent.updateById({ id: ID_A, name: 'New' }));

      const pivotWrites = written.filter((w) => w.records[0].modelName === 'IamPermissionRole');
      expect(pivotWrites.map((w) => w.records[0].event)).toEqual(['BULK_DELETED', 'BULK_CREATED']);
      expect(pivotWrites.every((w) => w.transaction === tx)).toBe(true);
      expect(pivotWrites[0].records[0]).toMatchObject({
        auditableId: null,
        oldValue: { roleId: ID_A, permissionId: 'p1' },
        correlationId: 'corr-1',
      });
    });

    it('fails visibly when called without the write transaction', async () => {
      const { parent } = createHarness();
      const writer = { write: vi.fn() };

      await expect(
        inContext(() =>
          parent.linkHook(pivotConfig(writer), AuditingSideEffectEvent.BULK_CREATED, [{}], {}),
        ),
      ).rejects.toThrow(/outside a transaction/);
      expect(writer.write).not.toHaveBeenCalled();
    });
  });

  describe('non-audited parent of an audited pivot (hasAuditedPivots)', () => {
    const linkInHook = (
      parent: ParentOfAuditedPivot,
      written: { records: AuditingRecord[]; transaction: unknown }[],
    ) => {
      const writer: RepositoryAuditing['writer'] = {
        write: vi.fn(async (records, options) => {
          written.push({ records, transaction: options.transaction });
        }),
      };
      vi.spyOn(parent, 'updatedByIdAggregateHook').mockImplementation(
        async (_aggregate, _model, options) => {
          await parent.linkHook(
            {
              aggregateName: 'IamPermissionRole',
              columns: ['roleId', 'permissionId'],
              auditing: { writer, excludedFields: [], maskedFields: [] },
            },
            AuditingSideEffectEvent.BULK_CREATED,
            [{ roleId: ID_A, permissionId: 'p1' }],
            options,
          );
        },
      );
    };

    it('opens a transaction, runs the parent write on it and writes only the pivot records', async () => {
      const { parent, db, tx, log, written } = createHarness({
        audited: false,
        auditedPivots: true,
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });
      linkInHook(parent, written);

      await inContext(() => parent.updateById({ id: ID_A, name: 'New' }));

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(log).toEqual(['db:transaction', 'tx:select', 'tx:update']);
      expect(written).toHaveLength(1);
      expect(written[0].transaction).toBe(tx);
      expect(written[0].records.map((r) => r.modelName)).toEqual(['IamPermissionRole']);
    });

    it('joins the caller transaction without a savepoint', async () => {
      const { parent, db, tx, log, written } = createHarness({
        audited: false,
        auditedPivots: true,
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });
      linkInHook(parent, written);

      await inContext(() =>
        parent.updateById({ id: ID_A, name: 'New' }, { updateByIdOptions: { transaction: tx } }),
      );

      expect(db.transaction).not.toHaveBeenCalled();
      expect(tx.transaction).not.toHaveBeenCalled();
      expect(log).toEqual(['tx:select', 'tx:update']);
      expect(written[0].transaction).toBe(tx);
    });

    it('reads the identity before opening the transaction', async () => {
      const { parent, db, log } = createHarness({
        audited: false,
        auditedPivots: true,
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });

      await expect(parent.updateById({ id: ID_A, name: 'New' })).rejects.toThrow(
        RequestContextNotOpenError,
      );

      expect(db.transaction).not.toHaveBeenCalled();
      expect(log).toEqual([]);
    });

    it('a parent with neither audit declaration nor audited pivots opens no transaction', async () => {
      const { parent, db, log } = createHarness({
        audited: false,
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'New' }],
      });

      await parent.updateById({ id: ID_A, name: 'New' });

      expect(db.transaction).not.toHaveBeenCalled();
      expect(log).toEqual(['db:select', 'db:update']);
    });
  });

  describe('links a parent delete cascades (deletingAggregateHook)', () => {
    const hookLogging = (
      repository: { deletingAggregateHook: (...args: any[]) => Promise<void> },
      log: string[],
      { read }: { read: boolean },
    ) => {
      const seen: { models: unknown[]; options: unknown }[] = [];
      vi.spyOn(repository, 'deletingAggregateHook').mockImplementation(
        async (readModels: () => Promise<unknown[]>, options: unknown) => {
          log.push('hook');
          seen.push({ models: read ? await readModels() : [], options });
        },
      );
      return seen;
    };

    it('deleteById hands the hook the pre-read row on the write transaction, before the delete', async () => {
      const { parent, tx, log } = createHarness({
        audited: false,
        auditedPivots: true,
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'Old' }],
      });
      const seen = hookLogging(parent, log, { read: true });

      await inContext(() => parent.deleteById(ID_A));

      expect(log).toEqual(['db:transaction', 'tx:select', 'hook', 'tx:delete']);
      expect(seen).toEqual([
        {
          models: [{ id: ID_A, name: 'Old' }],
          options: expect.objectContaining({ transaction: tx }),
        },
      ]);
    });

    it('delete reads the rows only when the hook asks, on the write transaction, before the delete', async () => {
      const { parent, tx, log } = createHarness({
        audited: false,
        auditedPivots: true,
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'Old' }],
      });
      const seen = hookLogging(parent, log, { read: true });

      await inContext(() => parent.delete({ queryStatement: { where: { id: { eq: ID_A } } } }));

      expect(log).toEqual(['db:transaction', 'hook', 'tx:select', 'tx:delete']);
      expect(seen[0].models).toEqual([{ id: ID_A, name: 'Old' }]);
      expect(seen[0].options).toMatchObject({ transaction: tx });
    });

    it('delete runs no read when the hook does not ask for the rows', async () => {
      const { catalyst, log } = createHarness({
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'Old' }],
      });
      hookLogging(catalyst, log, { read: false });

      await inContext(() => catalyst.delete({ queryStatement: { where: { id: { eq: ID_A } } } }));

      expect(log).toEqual(['db:transaction', 'hook', 'tx:delete', 'writer:tx']);
    });

    describe.each([['catalyst'], ['aggregate']] as const)(
      'delete (%s) reads the hook rows with the filter the DELETE uses',
      (flavor) => {
        // The set read must equal the set deleted: `limit`, `offset`, `order` and `aggregation` of
        // the client statement only shape a SELECT, while the DELETE ignores them.
        it.each([
          ['limit', { limit: 2 }],
          ['offset', { offset: 3 }],
          ['order', { order: [{ field: 'name', dir: 'asc' }] }],
          [
            'aggregation',
            {
              aggregation: {
                fields: [{ fn: 'count', field: 'id', as: 'total' }],
                groupBy: ['name'],
              },
            },
          ],
        ] as const)('drops the client %s from the read', async (_name, extra) => {
          const harness = createHarness({
            audited: false,
            auditedPivots: true,
            readRows: [{ id: ID_A, name: 'Old' }],
            writeRows: [{ id: ID_A, name: 'Old' }],
          });
          const repository = harness[flavor];
          hookLogging(repository, harness.log, { read: true });
          const findMany = vi.spyOn(repository as any, 'executeFindMany');

          await inContext(() =>
            repository.delete({
              queryStatement: { where: { name: { eq: 'Old' } }, ...extra } as never,
              constraint: { where: { id: { ne: ID_B } }, limit: 1 },
            }),
          );

          const statement = findMany.mock.calls[0][0] as Record<string, unknown>;
          expect(Object.keys(statement)).toEqual(['where']);
          expect(JSON.stringify(statement.where)).toContain('Old');
          expect(JSON.stringify(statement.where)).toContain(ID_B);
        });
      },
    );

    it.each([['catalyst'], ['aggregate']] as const)(
      'delete (%s) with allRows and no where reads the hook rows with no where key',
      async (flavor) => {
        // The Query DSL validator throws on a `where` key holding `undefined`, which would break
        // the documented `allRows` delete on a repository whose hook reads the rows.
        const harness = createHarness({
          audited: false,
          auditedPivots: true,
          readRows: [{ id: ID_A, name: 'Old' }],
          writeRows: [{ id: ID_A, name: 'Old' }],
        });
        const repository = harness[flavor];
        hookLogging(repository, harness.log, { read: true });
        const findMany = vi.spyOn(repository as any, 'executeFindMany');

        await inContext(() => repository.delete({ deleteOptions: { allRows: true } }));

        const statement = findMany.mock.calls[0][0] as Record<string, unknown>;
        expect(Object.keys(statement)).toEqual([]);
      },
    );

    it('the aggregate flavor calls the hook before deleteById and delete too', async () => {
      const { aggregate, log } = createHarness({
        readRows: [{ id: ID_A, name: 'Old' }],
        writeRows: [{ id: ID_A, name: 'Old' }],
      });
      const seen = hookLogging(aggregate, log, { read: true });

      await inContext(async () => {
        await aggregate.deleteById(ID_A);
        await aggregate.delete({ queryStatement: { where: { id: { eq: ID_A } } } });
      });

      expect(log).toEqual([
        'db:transaction',
        'tx:select',
        'hook',
        'tx:delete',
        'writer:tx',
        'db:transaction',
        'hook',
        'tx:select',
        'tx:delete',
        'writer:tx',
      ]);
      expect(seen.map((call) => call.models)).toEqual([
        [{ id: ID_A, name: 'Old' }],
        [{ id: ID_A, name: 'Old' }],
      ]);
    });
  });
});
