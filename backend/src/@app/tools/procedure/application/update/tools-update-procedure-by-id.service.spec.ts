// SYNTHESIZED — TDD spec for ToolsUpdateProcedureByIdService write-path security.
// The ONLY user-writable field is `isActive`. All other fields are either file-sourced
// (upScript/downScript/name/type/version) or system-managed by lifecycle endpoints/seeder
// (hash/executedAt/checkedAt/isExecuted/isUpdated/sort).
import { ToolsProcedureTypeEnum } from '@api/graphql.js';
import { ToolsDrizzleProcedureRepository } from '@app/tools/procedure/index.js';
import { Test } from '@nestjs/testing';
import type { MockedFunction } from 'vitest';
import { ToolsUpdateProcedureByIdService } from './tools-update-procedure-by-id.service.js';

describe('ToolsUpdateProcedureByIdService — write-path security', () => {
  let service: ToolsUpdateProcedureByIdService;
  let repositoryStub: { updateById: MockedFunction<any> };

  beforeEach(async () => {
    repositoryStub = { updateById: vi.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsUpdateProcedureByIdService,
        { provide: ToolsDrizzleProcedureRepository, useValue: repositoryStub },
      ],
    }).compile();

    service = moduleRef.get(ToolsUpdateProcedureByIdService);
    vi.clearAllMocks();
  });

  it('strips all file-sourced and system-managed fields; forwards only id + isActive', async () => {
    const maliciousPayload = Object.assign(
      { id: 'uuid-1', isActive: true },
      {
        // file-sourced
        upScript: 'DROP TABLE users;',
        downScript: 'DROP TABLE admins;',
        name: 'injected_name',
        type: ToolsProcedureTypeEnum.PROCEDURE,
        version: 999,
        // system-managed — a user must not be able to fake these
        hash: 'deadbeef',
        isExecuted: true,
        isUpdated: false,
        sort: 42,
        executedAt: '2026-01-01T00:00:00.000Z',
        checkedAt: '2026-01-01T00:00:00.000Z',
      },
    );

    await service.main(maliciousPayload as any);

    expect(repositoryStub.updateById).toHaveBeenCalledTimes(1);
    const persisted = repositoryStub.updateById.mock.calls[0][0];

    // File-sourced fields must be absent
    expect(persisted).not.toHaveProperty('upScript');
    expect(persisted).not.toHaveProperty('downScript');
    expect(persisted).not.toHaveProperty('name');
    expect(persisted).not.toHaveProperty('type');
    expect(persisted).not.toHaveProperty('version');

    // System-managed fields must be absent
    expect(persisted).not.toHaveProperty('hash');
    expect(persisted).not.toHaveProperty('isExecuted');
    expect(persisted).not.toHaveProperty('isUpdated');
    expect(persisted).not.toHaveProperty('sort');
    expect(persisted).not.toHaveProperty('executedAt');
    expect(persisted).not.toHaveProperty('checkedAt');

    // Only user-controllable fields must reach the repository
    expect(persisted).toHaveProperty('id', 'uuid-1');
    expect(persisted).toHaveProperty('isActive', true);
    expect(Object.keys(persisted)).toHaveLength(2);
  });
});
