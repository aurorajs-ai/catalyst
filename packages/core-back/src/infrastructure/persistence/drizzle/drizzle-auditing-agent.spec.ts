import type { Mock } from 'vitest';
import { AuditingMeta, AuditingSideEffectEvent } from '../../../domain/index.js';
import { DrizzleAuditingAgent } from './drizzle-auditing-agent.js';

const createAuditingMeta = (): AuditingMeta =>
  ({
    account: { id: 'account-1' },
    auditingRunner: { create: vi.fn() },
  }) as unknown as AuditingMeta;

describe('DrizzleAuditingAgent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('emits no event when there is no auditing meta (unaudited model)', () => {
    // must not throw and must not touch any runner
    expect(() =>
      DrizzleAuditingAgent.registerSideEffect({
        auditing: undefined,
        event: AuditingSideEffectEvent.CREATED,
        modelPath: 'user',
        modelName: 'User',
        data: { id: '1', name: 'Ana' },
      }),
    ).not.toThrow();
  });

  it('CREATED: emits newValue without timestamp columns and auditableId from the row', () => {
    const auditing = createAuditingMeta();

    DrizzleAuditingAgent.registerSideEffect({
      auditing,
      event: AuditingSideEffectEvent.CREATED,
      modelPath: 'user',
      modelName: 'User',
      data: { id: '1', name: 'Ana', createdAt: 'x', updatedAt: 'y', deletedAt: null },
    });

    expect(auditing.auditingRunner!.create).toHaveBeenCalledTimes(1);
    const [meta, now, event, modelPath, modelName, auditableId, oldValue, newValue] = (
      auditing.auditingRunner!.create as Mock
    ).mock.calls[0];
    expect(meta).toBe(auditing);
    expect(typeof now).toBe('string');
    expect(event).toBe(AuditingSideEffectEvent.CREATED);
    expect(modelPath).toBe('user');
    expect(modelName).toBe('User');
    expect(auditableId).toBe('1');
    expect(oldValue).toEqual({});
    expect(newValue).toEqual({ id: '1', name: 'Ana' });
  });

  it('BULK_CREATED: emits an array of newValues without timestamps', () => {
    const auditing = createAuditingMeta();

    DrizzleAuditingAgent.registerSideEffect({
      auditing,
      event: AuditingSideEffectEvent.BULK_CREATED,
      modelPath: 'user',
      modelName: 'User',
      data: [
        { id: '1', name: 'a', createdAt: 'x' },
        { id: '2', name: 'b', updatedAt: 'y' },
      ],
    });

    const [, , , , , , , newValue] = (auditing.auditingRunner!.create as Mock).mock.calls[0];
    expect(newValue).toEqual([
      { id: '1', name: 'a' },
      { id: '2', name: 'b' },
    ]);
  });

  it('UPDATED: computes oldValue/newValue as Obj.diff deltas from the explicit previous state', () => {
    const auditing = createAuditingMeta();

    DrizzleAuditingAgent.registerSideEffect({
      auditing,
      event: AuditingSideEffectEvent.UPDATED,
      modelPath: 'user',
      modelName: 'User',
      data: { id: '1', name: 'New', role: 'admin' },
      previousData: { id: '1', name: 'Old', role: 'admin' },
    });

    const [, , event, , , auditableId, oldValue, newValue] = (
      auditing.auditingRunner!.create as Mock
    ).mock.calls[0];
    expect(event).toBe(AuditingSideEffectEvent.UPDATED);
    expect(auditableId).toBe('1');
    // only the CHANGED properties travel — deltas via Obj.diff
    expect(newValue).toEqual({ name: 'New' });
    expect(oldValue).toEqual({ name: 'Old' });
  });

  it('DELETED: emits the prior row as oldValue', () => {
    const auditing = createAuditingMeta();

    DrizzleAuditingAgent.registerSideEffect({
      auditing,
      event: AuditingSideEffectEvent.DELETED,
      modelPath: 'user',
      modelName: 'User',
      data: { id: '1', name: 'Ana', createdAt: 'x' },
    });

    const [, , event, , , auditableId, oldValue, newValue] = (
      auditing.auditingRunner!.create as Mock
    ).mock.calls[0];
    expect(event).toBe(AuditingSideEffectEvent.DELETED);
    expect(auditableId).toBe('1');
    expect(oldValue).toEqual({ id: '1', name: 'Ana' });
    expect(newValue).toEqual({});
  });

  it('UPSERTED: unwraps a single-element array and emits the event (parity with the Sequelize agent)', () => {
    const auditing = createAuditingMeta();

    DrizzleAuditingAgent.registerSideEffect({
      auditing,
      event: AuditingSideEffectEvent.UPSERTED,
      modelPath: 'user',
      modelName: 'User',
      data: [{ id: '1', name: 'Ana' }],
    });

    expect(auditing.auditingRunner!.create).toHaveBeenCalledTimes(1);
    const [, , event] = (auditing.auditingRunner!.create as Mock).mock.calls[0];
    expect(event).toBe(AuditingSideEffectEvent.UPSERTED);
  });
});
