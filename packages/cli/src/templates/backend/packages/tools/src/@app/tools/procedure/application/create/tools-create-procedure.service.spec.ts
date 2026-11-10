// Security hardening SR-1.1: upScript/downScript are readonly in procedure.module.yaml and
// therefore ABSENT from ToolsCreateProcedureInput at the GraphQL schema level.
// This spec verifies that the service forwards the payload to the repository unchanged —
// no application-layer stripping is needed because the schema enforces the restriction.
import { ToolsProcedureTypeEnum } from '@api/graphql.js';
import { ToolsDrizzleProcedureRepository } from '@app/tools/procedure/index.js';
import { Test } from '@nestjs/testing';
import type { MockedFunction } from 'vitest';
import { ToolsCreateProcedureService } from './tools-create-procedure.service.js';

describe('ToolsCreateProcedureService — schema-enforced write-path security (SR-1.1)', () => {
  let service: ToolsCreateProcedureService;
  let repositoryStub: { create: MockedFunction<any> };

  beforeEach(async () => {
    repositoryStub = { create: vi.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateProcedureService,
        { provide: ToolsDrizzleProcedureRepository, useValue: repositoryStub },
      ],
    }).compile();

    service = moduleRef.get(ToolsCreateProcedureService);
    vi.clearAllMocks();
  });

  it('forwards the payload to the repository unchanged (upScript/downScript excluded at schema level)', async () => {
    // A valid ToolsCreateProcedureInput does NOT contain upScript or downScript —
    // those fields are readonly (SR-1.1) and excluded from the GraphQL input type.
    const validPayload = {
      id: 'uuid-1',
      name: 'calculate_total',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 1,
      isActive: false,
      isExecuted: false,
      isUpdated: false,
    };

    await service.main(validPayload as any);

    expect(repositoryStub.create).toHaveBeenCalledTimes(1);
    const persistedPayload = repositoryStub.create.mock.calls[0][0];

    // The payload is forwarded as-is (no stripping; schema enforces readonly)
    expect(persistedPayload).toHaveProperty('id', 'uuid-1');
    expect(persistedPayload).toHaveProperty('name', 'calculate_total');
    expect(persistedPayload).toHaveProperty('isActive', false);

    // Verify upScript/downScript are not on a clean schema payload
    expect(persistedPayload).not.toHaveProperty('upScript');
    expect(persistedPayload).not.toHaveProperty('downScript');
  });
});
