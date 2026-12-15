import { AuditingDrizzleDataChangeRepository } from '@app/auditing/data-change/index.js';
import { AuditingSideEffectEvent, type AuditingRecord } from '@aurorajs.dev/core-back';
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

  it('propagates an insert failure so the audited write aborts', async () => {
    repository.insert.mockRejectedValue(new Error('insert failed'));

    await expect(adapter.write([record('r1')], { transaction: {} })).rejects.toThrow(
      'insert failed',
    );
  });
});
