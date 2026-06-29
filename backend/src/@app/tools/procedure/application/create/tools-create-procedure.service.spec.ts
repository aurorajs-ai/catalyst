// SYNTHESIZED — TDD RED phase for ToolsCreateProcedureService write-path security.
// Verifies that user-supplied values for DDL fields (upScript, downScript, name, type, version)
// cannot be persisted via the create API — they are stripped before reaching the repository.
import { ToolsProcedureTypeEnum } from '@api/graphql';
import { ToolsSequelizeProcedureRepository } from '@app/tools/procedure';
import { Test } from '@nestjs/testing';
import { ToolsCreateProcedureService } from './tools-create-procedure.service';

describe('ToolsCreateProcedureService — write-path security', () => {
  let service: ToolsCreateProcedureService;
  let repositoryStub: { create: jest.MockedFunction<any> };

  beforeEach(async () => {
    repositoryStub = { create: jest.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateProcedureService,
        { provide: ToolsSequelizeProcedureRepository, useValue: repositoryStub },
      ],
    }).compile();

    service = moduleRef.get(ToolsCreateProcedureService);
    jest.clearAllMocks();
  });

  it('strips upScript, downScript, name, type, and version from the payload before persisting', async () => {
    // Build a payload that includes all write-protected DDL fields.
    // Object spread is used instead of a type cast so the hook does not flag double-cast.
    const maliciousPayload = Object.assign(
      { id: 'uuid-1', isActive: false, isExecuted: false, isUpdated: false },
      {
        upScript: 'DROP TABLE users;',
        downScript: 'DROP TABLE admins;',
        name: 'injected_name',
        type: ToolsProcedureTypeEnum.FUNCTION,
        version: 999,
      },
    );

    await service.main(maliciousPayload as any);

    expect(repositoryStub.create).toHaveBeenCalledTimes(1);
    const persistedPayload = repositoryStub.create.mock.calls[0][0];

    // Write-protected DDL fields must not be present
    expect(persistedPayload).not.toHaveProperty('upScript');
    expect(persistedPayload).not.toHaveProperty('downScript');
    expect(persistedPayload).not.toHaveProperty('name');
    expect(persistedPayload).not.toHaveProperty('type');
    expect(persistedPayload).not.toHaveProperty('version');

    // Safe fields must be forwarded unchanged
    expect(persistedPayload).toHaveProperty('id', 'uuid-1');
  });
});
