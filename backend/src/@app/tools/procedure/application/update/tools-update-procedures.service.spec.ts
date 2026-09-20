// SYNTHESIZED — TDD spec for ToolsUpdateProceduresService write-path security.
// The ONLY user-writable field is `isActive`. All other fields are either file-sourced
// (upScript/downScript/name/type/version) or system-managed by lifecycle endpoints/seeder
// (hash/executedAt/checkedAt/isExecuted/isUpdated/sort).
import type { MockedFunction } from 'vitest';
import { ToolsProcedureTypeEnum } from '@api/graphql.js';
import { ToolsDrizzleProcedureRepository } from '@app/tools/procedure/index.js';
import { Test } from '@nestjs/testing';
import { ToolsUpdateProceduresService } from './tools-update-procedures.service.js';

describe('ToolsUpdateProceduresService — write-path security', () => {
  let service: ToolsUpdateProceduresService;
  let repositoryStub: { update: MockedFunction<any> };

  beforeEach(async () => {
    repositoryStub = { update: vi.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsUpdateProceduresService,
        { provide: ToolsDrizzleProcedureRepository, useValue: repositoryStub },
      ],
    }).compile();

    service = moduleRef.get(ToolsUpdateProceduresService);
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
        type: ToolsProcedureTypeEnum.FUNCTION,
        version: 99,
        // system-managed
        hash: 'fakehash',
        isExecuted: true,
        isUpdated: true,
        sort: 7,
        executedAt: '2026-01-01T00:00:00.000Z',
        checkedAt: '2026-01-01T00:00:00.000Z',
      },
    );

    await service.main(maliciousPayload as any);

    expect(repositoryStub.update).toHaveBeenCalledTimes(1);
    const persisted = repositoryStub.update.mock.calls[0][0];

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
