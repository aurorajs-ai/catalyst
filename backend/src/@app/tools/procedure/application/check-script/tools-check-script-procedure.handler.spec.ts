// SYNTHESIZED — TDD spec for ToolsCheckScriptProcedureHandler (Drizzle port, F3).
import { ToolsProcedureTypeEnum, ToolsUpdateProcedureByIdInput } from '@api/graphql.js';
import { ToolsFindProcedureByIdService } from '@app/tools/procedure/index.js';
import { ToolsExecuteProcedureService } from '@app/tools/procedure/shared/services/index.js';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsCheckScriptProcedureHandler } from './tools-check-script-procedure.handler.js';

describe('ToolsCheckScriptProcedureHandler', () => {
  let handler: ToolsCheckScriptProcedureHandler;

  const findProcedureByIdService = { main: vi.fn() };
  const executeProcedureService = { computeLiveHash: vi.fn(), updateFlags: vi.fn() };

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCheckScriptProcedureHandler,
        { provide: ToolsFindProcedureByIdService, useValue: findProcedureByIdService },
        { provide: ToolsExecuteProcedureService, useValue: executeProcedureService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsCheckScriptProcedureHandler);
  });

  it('looks up by the exact payload.id — asserts correct find call', async () => {
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-proc' };
    const procedure = {
      id: 'uuid-proc',
      name: 'calculate_order_total',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 1,
      hash: 'a'.repeat(64),
    };

    findProcedureByIdService.main.mockResolvedValue(procedure);
    executeProcedureService.computeLiveHash.mockResolvedValue('a'.repeat(64));
    executeProcedureService.updateFlags.mockResolvedValue(undefined);

    await handler.main(payload, undefined, handlerMeta);

    // Must call findById with the raw id string, NOT a {column,operator,value} QueryStatement
    expect(findProcedureByIdService.main).toHaveBeenCalledWith('uuid-proc', undefined, handlerMeta);
  });

  it('sets isUpdated=false when live hash matches stored hash (no drift)', async () => {
    const storedHash = 'a'.repeat(64);
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-proc' };
    const procedure = {
      id: 'uuid-ver',
      name: 'calculate_order_total',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 2,
      hash: storedHash,
    };

    findProcedureByIdService.main.mockResolvedValue(procedure);
    executeProcedureService.computeLiveHash.mockResolvedValue(storedHash);
    executeProcedureService.updateFlags.mockResolvedValue(undefined);

    const result = await handler.main(payload, undefined, handlerMeta);

    expect(result).toBe(true);
    expect(executeProcedureService.updateFlags).toHaveBeenCalledWith(
      'uuid-ver',
      expect.objectContaining({ isUpdated: false, checkedAt: expect.any(String) }),
    );
  });

  it('sets isUpdated=true when live hash differs from stored hash (drift detected)', async () => {
    const storedHash = 'a'.repeat(64);
    const liveHash = 'b'.repeat(64);
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-proc' };
    const procedure = {
      id: 'uuid-ver',
      name: 'drifted_fn',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 1,
      hash: storedHash,
    };

    findProcedureByIdService.main.mockResolvedValue(procedure);
    executeProcedureService.computeLiveHash.mockResolvedValue(liveHash);
    executeProcedureService.updateFlags.mockResolvedValue(undefined);

    const result = await handler.main(payload, undefined, handlerMeta);

    expect(result).toBe(true);
    expect(executeProcedureService.updateFlags).toHaveBeenCalledWith(
      'uuid-ver',
      expect.objectContaining({ isUpdated: true, checkedAt: expect.any(String) }),
    );
  });

  it('branches by type — passes TRIGGER type to computeLiveHash', async () => {
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-trig' };
    const procedure = {
      id: 'uuid-trig',
      name: 'audit_trigger',
      type: ToolsProcedureTypeEnum.TRIGGER,
      version: 1,
      hash: 'c'.repeat(64),
    };

    findProcedureByIdService.main.mockResolvedValue(procedure);
    executeProcedureService.computeLiveHash.mockResolvedValue('c'.repeat(64));
    executeProcedureService.updateFlags.mockResolvedValue(undefined);

    await handler.main(payload, undefined, handlerMeta);

    expect(executeProcedureService.computeLiveHash).toHaveBeenCalledWith(
      'audit_trigger',
      ToolsProcedureTypeEnum.TRIGGER,
      null,
    );
  });

  it('throws NotFoundException when procedure is not found', async () => {
    const payload: ToolsUpdateProcedureByIdInput = { id: 'missing' };
    findProcedureByIdService.main.mockResolvedValue(null);

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(NotFoundException);
  });
});
