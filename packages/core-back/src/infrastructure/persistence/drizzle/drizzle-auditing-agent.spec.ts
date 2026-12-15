import {
  AuditingRecord,
  AuditingSideEffectEvent,
  REQUEST_CONTEXT_ACTOR_KIND,
  RequestContext,
  RequestContextNotOpenError,
} from '../../../domain/index.js';
import { DrizzleAuditingAgent, RepositoryAuditing } from './drizzle-auditing-agent.js';

const TRANSACTION = { tag: 'tx' };

const IDENTITY = {
  actorKind: 'account' as const,
  actorId: 'acc-1',
  impersonatedBy: null,
  tenantIds: ['t-1'],
  correlationId: 'corr-1',
};

function createAuditing(overrides: Partial<Omit<RepositoryAuditing, 'writer'>> = {}) {
  const write = vi.fn().mockResolvedValue(undefined);
  const auditing: RepositoryAuditing = {
    writer: { write },
    excludedFields: [],
    maskedFields: [],
    ...overrides,
  };
  return { auditing, write };
}

async function register(
  auditing: RepositoryAuditing,
  input: {
    event: AuditingSideEffectEvent;
    rows: Record<string, unknown>[];
    previousRows?: Record<string, unknown>[];
    columns?: string[];
    keyFields?: string[];
  },
): Promise<AuditingRecord[]> {
  const write = auditing.writer.write as ReturnType<typeof vi.fn>;
  const allKeys = [...input.rows, ...(input.previousRows ?? [])].flatMap((row) => Object.keys(row));
  await DrizzleAuditingAgent.registerSideEffect({
    auditing,
    identity: IDENTITY,
    transaction: TRANSACTION,
    modelPath: 'iam/user',
    modelName: 'IamUser',
    columns: [...new Set(allKeys)],
    keyFields: ['id'],
    ...input,
  });
  return write.mock.calls.length ? write.mock.calls[0][0] : [];
}

describe('DrizzleAuditingAgent — record building', () => {
  describe('one record per row for each event', () => {
    it('CREATED carries the row as newValue, a null oldValue and its auditableId', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.CREATED,
        rows: [{ id: '1', name: 'Ana' }],
      });

      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({
        event: 'CREATED',
        modelPath: 'iam/user',
        modelName: 'IamUser',
        auditableId: '1',
        oldValue: null,
        newValue: { id: '1', name: 'Ana' },
      });
    });

    it('BULK_CREATED writes one record per row, each with its own auditableId', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.BULK_CREATED,
        rows: [
          { id: '1', name: 'a' },
          { id: '2', name: 'b' },
          { id: '3', name: 'c' },
        ],
      });

      expect(records.map((record) => [record.event, record.auditableId, record.newValue])).toEqual(
        [
          ['BULK_CREATED', '1', { id: '1', name: 'a' }],
          ['BULK_CREATED', '2', { id: '2', name: 'b' }],
          ['BULK_CREATED', '3', { id: '3', name: 'c' }],
        ],
      );
    });

    it('UPSERTED records the resulting row with a null oldValue', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.UPSERTED,
        rows: [{ id: '1', name: 'Ana' }],
      });

      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({
        event: 'UPSERTED',
        auditableId: '1',
        oldValue: null,
        newValue: { id: '1', name: 'Ana' },
      });
    });

    it('DELETED carries the row as oldValue and a null newValue', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.DELETED,
        rows: [{ id: '1', name: 'Ana' }],
      });

      expect(records[0]).toMatchObject({
        event: 'DELETED',
        auditableId: '1',
        oldValue: { id: '1', name: 'Ana' },
        newValue: null,
      });
    });

    it('BULK_DELETED writes one record per affected row', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.BULK_DELETED,
        rows: [
          { id: '1', name: 'a' },
          { id: '2', name: 'b' },
        ],
      });

      expect(records.map((record) => [record.event, record.auditableId])).toEqual([
        ['BULK_DELETED', '1'],
        ['BULK_DELETED', '2'],
      ]);
    });

    it('BULK_UPDATED writes one record per affected row paired with its previous row by id', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.BULK_UPDATED,
        rows: [
          { id: '1', status: 'closed' },
          { id: '2', status: 'closed' },
        ],
        previousRows: [
          { id: '2', status: 'open' },
          { id: '1', status: 'draft' },
        ],
      });

      expect(
        records.map((record) => [record.auditableId, record.oldValue, record.newValue]),
      ).toEqual([
        ['1', { status: 'draft' }, { status: 'closed' }],
        ['2', { status: 'open' }, { status: 'closed' }],
      ]);
    });

    it('sets auditableId to null for a row without an id (composite-key pivot)', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.BULK_CREATED,
        rows: [{ roleId: 'r1', permissionId: 'p1' }],
      });

      expect(records[0].auditableId).toBeNull();
      expect(records[0].newValue).toEqual({ roleId: 'r1', permissionId: 'p1' });
    });

    it('delivers every record in one write call with the transaction it was given', async () => {
      const { auditing, write } = createAuditing();

      await register(auditing, {
        event: AuditingSideEffectEvent.BULK_CREATED,
        rows: [{ id: '1' }, { id: '2' }],
      });

      expect(write).toHaveBeenCalledTimes(1);
      expect(write.mock.calls[0][1].transaction).toBe(TRANSACTION);
    });

    it('gives every record its own uuid and a creation instant', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.BULK_CREATED,
        rows: [{ id: '1' }, { id: '2' }],
      });

      expect(records[0].id).toMatch(/^[0-9a-f-]{36}$/);
      expect(records[0].id).not.toBe(records[1].id);
      expect(new Date(records[0].createdAt).toISOString()).toBe(records[0].createdAt);
    });
  });

  describe('per-column delta on UPDATED', () => {
    it('emits only the columns that differ, each with its whole value', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.UPDATED,
        rows: [{ id: '1', name: 'X', settings: { a: 1, b: 3 } }],
        previousRows: [{ id: '1', name: 'X', settings: { a: 1, b: 2 } }],
      });

      expect(records).toHaveLength(1);
      expect(records[0].event).toBe('UPDATED');
      expect(records[0].auditableId).toBe('1');
      expect(records[0].oldValue).toEqual({ settings: { a: 1, b: 2 } });
      expect(records[0].newValue).toEqual({ settings: { a: 1, b: 3 } });
    });

    it('treats an array column as one whole value, not a per-element fragment', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.UPDATED,
        rows: [{ id: '1', tags: ['a', 'c'] }],
        previousRows: [{ id: '1', tags: ['a', 'b'] }],
      });

      expect(records[0].oldValue).toEqual({ tags: ['a', 'b'] });
      expect(records[0].newValue).toEqual({ tags: ['a', 'c'] });
    });

    it('does not report a jsonb column whose content is deeply equal', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.UPDATED,
        rows: [{ id: '1', name: 'B', settings: { a: { b: [1, 2] } } }],
        previousRows: [{ id: '1', name: 'A', settings: { a: { b: [1, 2] } } }],
      });

      expect(records[0].oldValue).toEqual({ name: 'A' });
      expect(records[0].newValue).toEqual({ name: 'B' });
    });

    it('writes nothing when the delta is empty', async () => {
      const { auditing, write } = createAuditing();

      await register(auditing, {
        event: AuditingSideEffectEvent.UPDATED,
        rows: [{ id: '1', name: 'A' }],
        previousRows: [{ id: '1', name: 'A' }],
      });

      expect(write).not.toHaveBeenCalled();
    });

    it('writes nothing when only updatedAt changed', async () => {
      const { auditing, write } = createAuditing();

      await register(auditing, {
        event: AuditingSideEffectEvent.UPDATED,
        rows: [{ id: '1', name: 'A', updatedAt: '2026-02-01' }],
        previousRows: [{ id: '1', name: 'A', updatedAt: '2026-01-01' }],
      });

      expect(write).not.toHaveBeenCalled();
    });
  });

  describe('only the physical columns of the table', () => {
    const relationRow = { id: '1', name: 'A', role: { id: 'r1', apiKey: 'sk-live-123' } };

    it('ignores a key that is not a column on create and delete', async () => {
      const { auditing } = createAuditing();

      const created = await register(auditing, {
        event: AuditingSideEffectEvent.CREATED,
        rows: [relationRow],
        columns: ['id', 'name'],
      });

      expect(created[0].newValue).toEqual({ id: '1', name: 'A' });
      expect(JSON.stringify(created[0])).not.toContain('sk-live-123');
    });

    it('never writes a loaded relation into the delta of an update', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.UPDATED,
        rows: [{ id: '1', name: 'B' }],
        previousRows: [{ ...relationRow }],
        columns: ['id', 'name'],
      });

      expect(records[0].oldValue).toEqual({ name: 'A' });
      expect(records[0].newValue).toEqual({ name: 'B' });
      expect(JSON.stringify(records[0])).not.toContain('sk-live-123');
    });
  });

  describe('pairing of previous and current rows', () => {
    it('throws when an updated row has no previous row, writing nothing', async () => {
      const { auditing, write } = createAuditing();

      await expect(
        register(auditing, {
          event: AuditingSideEffectEvent.BULK_UPDATED,
          rows: [{ id: '1', name: 'B' }],
          previousRows: [{ id: '2', name: 'A' }],
        }),
      ).rejects.toThrow(/no previous row/);
      expect(write).not.toHaveBeenCalled();
    });

    it('pairs by the real primary key, composite included', async () => {
      const { auditing } = createAuditing();

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.BULK_UPDATED,
        keyFields: ['roleId', 'permissionId'],
        rows: [
          { roleId: 'r', permissionId: 'p1', level: 2 },
          { roleId: 'r', permissionId: 'p2', level: 3 },
        ],
        previousRows: [
          { roleId: 'r', permissionId: 'p2', level: 1 },
          { roleId: 'r', permissionId: 'p1', level: 1 },
        ],
      });

      expect(records.map((record) => [record.oldValue, record.newValue])).toEqual([
        [{ level: 1 }, { level: 2 }],
        [{ level: 1 }, { level: 3 }],
      ]);
    });
  });

  describe('exclusion', () => {
    it('never carries createdAt, updatedAt or deletedAt', async () => {
      const { auditing } = createAuditing();

      const created = await register(auditing, {
        event: AuditingSideEffectEvent.CREATED,
        rows: [{ id: '1', name: 'Ana', createdAt: 'x', updatedAt: 'y', deletedAt: null }],
      });

      expect(created[0].newValue).toEqual({ id: '1', name: 'Ana' });
    });

    it('drops a declared excluded field from create and delete payloads', async () => {
      const { auditing } = createAuditing({ excludedFields: ['diagnosis'] });

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.DELETED,
        rows: [{ id: '1', diagnosis: 'secret', status: 'ok' }],
      });

      expect(records[0].oldValue).toEqual({ id: '1', status: 'ok' });
    });

    it('drops an excluded field that changed together with another field, even as a key', async () => {
      const { auditing } = createAuditing({ excludedFields: ['diagnosis'] });

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.UPDATED,
        rows: [{ id: '1', diagnosis: 'new', status: 'closed' }],
        previousRows: [{ id: '1', diagnosis: 'old', status: 'open' }],
      });

      expect(records[0].oldValue).toEqual({ status: 'open' });
      expect(records[0].newValue).toEqual({ status: 'closed' });
      expect(Object.keys(records[0].oldValue!)).not.toContain('diagnosis');
      expect(Object.keys(records[0].newValue!)).not.toContain('diagnosis');
    });

    it('writes nothing when the only change is an excluded field', async () => {
      const { auditing, write } = createAuditing({ excludedFields: ['diagnosis'] });

      await register(auditing, {
        event: AuditingSideEffectEvent.UPDATED,
        rows: [{ id: '1', diagnosis: 'new' }],
        previousRows: [{ id: '1', diagnosis: 'old' }],
      });

      expect(write).not.toHaveBeenCalled();
    });
  });

  describe('masking', () => {
    it('shows a changed masked field as "[masked]" on both sides', async () => {
      const { auditing } = createAuditing({ maskedFields: ['cardNumber'] });

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.UPDATED,
        rows: [{ id: '1', cardNumber: '4111', name: 'A' }],
        previousRows: [{ id: '1', cardNumber: '5500', name: 'A' }],
      });

      expect(records[0].oldValue).toEqual({ cardNumber: '[masked]' });
      expect(records[0].newValue).toEqual({ cardNumber: '[masked]' });
    });

    it('does not report an unchanged masked field', async () => {
      const { auditing } = createAuditing({ maskedFields: ['cardNumber'] });

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.UPDATED,
        rows: [{ id: '1', cardNumber: '4111', name: 'B' }],
        previousRows: [{ id: '1', cardNumber: '4111', name: 'A' }],
      });

      expect(records[0].oldValue).toEqual({ name: 'A' });
      expect(records[0].newValue).toEqual({ name: 'B' });
    });

    it('masks a field that holds a value on create, never leaking the stored value', async () => {
      const { auditing } = createAuditing({ maskedFields: ['password'] });

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.CREATED,
        rows: [{ id: '1', email: 'a@b.c', password: '$2b$hash' }],
      });

      expect(records[0].newValue).toEqual({ id: '1', email: 'a@b.c', password: '[masked]' });
      expect(JSON.stringify(records[0])).not.toContain('$2b$hash');
    });

    it('masks a field on delete and omits a masked field that holds no value', async () => {
      const { auditing } = createAuditing({ maskedFields: ['password', 'pin'] });

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.DELETED,
        rows: [{ id: '1', password: 'hash', pin: null }],
      });

      expect(records[0].oldValue).toEqual({ id: '1', password: '[masked]' });
    });

    it('keeps a masked field that is also excluded out of the record', async () => {
      const { auditing } = createAuditing({
        excludedFields: ['password'],
        maskedFields: ['password'],
      });

      const created = await register(auditing, {
        event: AuditingSideEffectEvent.CREATED,
        rows: [{ id: '1', password: 'hash' }],
      });

      expect(created[0].newValue).toEqual({ id: '1' });
    });

    it('masks per column on update, leaving the other changed columns readable', async () => {
      const { auditing } = createAuditing({ maskedFields: ['secretNote'] });

      const records = await register(auditing, {
        event: AuditingSideEffectEvent.UPDATED,
        rows: [{ id: '1', secretNote: 'n2', settings: { a: 2 } }],
        previousRows: [{ id: '1', secretNote: 'n1', settings: { a: 1 } }],
      });

      expect(records[0].oldValue).toEqual({ secretNote: '[masked]', settings: { a: 1 } });
      expect(records[0].newValue).toEqual({ secretNote: '[masked]', settings: { a: 2 } });
    });
  });

  describe('identity on the record', () => {
    it('copies the identity it is given onto every record, with a copied tenant array', async () => {
      const { auditing, write } = createAuditing();
      const identity = {
        actorKind: 'account' as const,
        actorId: 'acc-9',
        impersonatedBy: 'op-1',
        tenantIds: ['t-1', 't-2'],
        correlationId: 'corr-9',
      };

      await DrizzleAuditingAgent.registerSideEffect({
        auditing,
        identity,
        transaction: TRANSACTION,
        event: AuditingSideEffectEvent.CREATED,
        modelPath: 'iam/user',
        modelName: 'IamUser',
        columns: ['id'],
        rows: [{ id: '1' }],
      });

      const [record] = write.mock.calls[0][0];
      expect(record).toMatchObject({
        actorKind: 'account',
        actorId: 'acc-9',
        impersonatedBy: 'op-1',
        tenantIds: ['t-1', 't-2'],
        correlationId: 'corr-9',
      });
      expect(record.tenantIds).not.toBe(identity.tenantIds);
    });
  });

  describe('readIdentity', () => {
    const seed = {
      correlationId: 'corr-1',
      actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, id: 'acc-1' },
      impersonatedBy: 'op-1',
      tenants: ['t-1', 't-2'],
    };

    it('reads actor, impersonator, tenants and correlation id from the open context', () => {
      const identity = RequestContext.run(seed, () => DrizzleAuditingAgent.readIdentity());

      expect(identity).toEqual({
        actorKind: 'account',
        actorId: 'acc-1',
        impersonatedBy: 'op-1',
        tenantIds: ['t-1', 't-2'],
        correlationId: 'corr-1',
      });
    });

    it('returns a plain mutable copy of the tenants, never the frozen context array', () => {
      const identity = RequestContext.run(seed, () => DrizzleAuditingAgent.readIdentity());

      expect(Object.isFrozen(identity.tenantIds)).toBe(false);
    });

    it('returns an empty tenant list, never null, for a system actor without tenants', () => {
      const identity = RequestContext.run(
        {
          correlationId: 'c',
          actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: 'tools.job' },
          impersonatedBy: null,
          tenants: [],
        },
        () => DrizzleAuditingAgent.readIdentity(),
      );

      expect(identity.actorKind).toBe('system');
      expect(identity.actorId).toBe('tools.job');
      expect(identity.tenantIds).toEqual([]);
    });

    it('returns a null actor kind and id for an anonymous context', () => {
      const identity = RequestContext.run(
        { correlationId: 'c', actor: null, impersonatedBy: null, tenants: [] },
        () => DrizzleAuditingAgent.readIdentity(),
      );

      expect(identity.actorKind).toBeNull();
      expect(identity.actorId).toBeNull();
    });

    it('throws RequestContextNotOpenError outside a context', () => {
      expect(() => DrizzleAuditingAgent.readIdentity()).toThrow(RequestContextNotOpenError);
    });
  });
});
