import { AuditingDataChangeActorKindEnum } from '@api/graphql.js';
import { AuditingDrizzleDataChangeRepository } from '@app/auditing/data-change/index.js';
import {
  AuditingSideEffectEvent,
  REQUEST_CONTEXT_ACTOR_KIND,
  type AuditingRecord,
} from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import { AuditingDataChangeWriterAdapter } from './auditing-data-change-writer.adapter.js';

const record = (id: string): AuditingRecord => ({
  id,
  event: AuditingSideEffectEvent.UPDATED,
  modelPath: 'iam/role',
  modelName: 'IamRole',
  auditableId: 'role-1',
  oldValue: { name: 'a' },
  newValue: { name: 'b' },
  actorKind: null,
  actorId: null,
  impersonatedBy: null,
  tenantIds: [],
  correlationId: 'corr-1',
  createdAt: '2026-12-15T10:00:00.000Z',
});

describe('AuditingDataChangeWriterAdapter', () => {
  let adapter: AuditingDataChangeWriterAdapter;
  const repository = { insert: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuditingDataChangeWriterAdapter,
        { provide: AuditingDrizzleDataChangeRepository, useValue: repository },
      ],
    }).compile();

    adapter = moduleRef.get(AuditingDataChangeWriterAdapter);
  });

  it('inserts all the records in one statement on the given transaction', async () => {
    const transaction = { tx: true };
    const records = [record('r1'), record('r2'), record('r3')];

    await adapter.write(records, { transaction });

    expect(repository.insert).toHaveBeenCalledTimes(1);
    expect(repository.insert).toHaveBeenCalledWith(
      records.map(({ createdAt: _createdAt, ...input }) => input),
      { insertOptions: { transaction } },
    );
  });

  it.each([
    [REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, AuditingDataChangeActorKindEnum.ACCOUNT],
    [REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, AuditingDataChangeActorKindEnum.SYSTEM],
    [REQUEST_CONTEXT_ACTOR_KIND.ANONYMOUS, AuditingDataChangeActorKindEnum.ANONYMOUS],
  ])('keeps the actor kind %s as %s', async (kind, expected) => {
    await adapter.write([{ ...record('r1'), actorKind: kind, actorId: 'actor-1' }], {
      transaction: {},
    });

    const [[inserted]] = repository.insert.mock.calls[0];
    expect(inserted).toMatchObject({ actorKind: expected, actorId: 'actor-1' });
  });

  it('keeps a null actor kind for a context without actor', async () => {
    await adapter.write([record('r1')], { transaction: {} });

    expect(repository.insert.mock.calls[0][0][0].actorKind).toBeNull();
  });

  it('fails the write on an actor kind it cannot map instead of dropping it', async () => {
    const unknown = { ...record('r1'), actorKind: 'robot' as AuditingRecord['actorKind'] };

    await expect(adapter.write([unknown], { transaction: {} })).rejects.toThrow('robot');
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it('propagates an insert failure so the audited write aborts', async () => {
    repository.insert.mockRejectedValue(new Error('insert failed'));

    await expect(adapter.write([record('r1')], { transaction: {} })).rejects.toThrow(
      'insert failed',
    );
  });
});
