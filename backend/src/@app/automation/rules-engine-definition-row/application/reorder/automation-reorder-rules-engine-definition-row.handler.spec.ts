import { AutomationGetRulesEngineDefinitionRowsService } from '@app/automation/rules-engine-definition-row/application/get/automation-get-rules-engine-definition-rows.service.js';
import { AutomationUpdateRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/update/automation-update-rules-engine-definition-row-by-id.service.js';
import { AutomationFindRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/find/automation-find-rules-engine-definition-by-id.service.js';
import { AutomationRulesEngineRenumberService } from '@app/automation/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AutomationReorderRulesEngineDefinitionRowHandler } from './automation-reorder-rules-engine-definition-row.handler.js';

/**
 * Reordering the rows of one definition (specs/rules-engine-decision-tables: "Definitions and rows
 * are reordered atomically"): positions stored and the entity of the definition renumbered in one
 * transaction; a list that is not exactly the current rows is rejected before any write.
 */
describe('AutomationReorderRulesEngineDefinitionRowHandler', () => {
  const DEFINITION_ID = 'def-1';
  const ENTITY_ID = 'entity-1';
  const tx = { marker: 'FAKE_TX_HANDLE' };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const txMeta = {
    ...handlerMeta,
    repositoryOptions: { ...handlerMeta.repositoryOptions, transaction: tx },
  };

  const db = { transaction: vi.fn() };
  const findDefinitionByIdService = { main: vi.fn() };
  const getRowsService = { main: vi.fn() };
  const updateRowByIdService = { main: vi.fn() };
  const renumberService = { main: vi.fn() };

  let handler: AutomationReorderRulesEngineDefinitionRowHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) =>
      callback(tx),
    );
    findDefinitionByIdService.main.mockResolvedValue({ id: DEFINITION_ID, entityId: ENTITY_ID });
    getRowsService.main.mockResolvedValue([
      { id: 'r1', sort: 0 },
      { id: 'r2', sort: 1 },
      { id: 'r3', sort: 2 },
    ]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationReorderRulesEngineDefinitionRowHandler,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        {
          provide: AutomationFindRulesEngineDefinitionByIdService,
          useValue: findDefinitionByIdService,
        },
        { provide: AutomationGetRulesEngineDefinitionRowsService, useValue: getRowsService },
        {
          provide: AutomationUpdateRulesEngineDefinitionRowByIdService,
          useValue: updateRowByIdService,
        },
        { provide: AutomationRulesEngineRenumberService, useValue: renumberService },
      ],
    }).compile();

    handler = moduleRef.get(AutomationReorderRulesEngineDefinitionRowHandler);
  });

  it('stores the moved positions and renumbers the entity of the definition, in one transaction', async () => {
    const result = await handler.main(
      { definitionId: DEFINITION_ID, rowIds: ['r2', 'r1', 'r3'] },
      handlerMeta,
    );

    expect(result).toBe(true);
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(updateRowByIdService.main.mock.calls.map(([payload]) => payload)).toEqual([
      { id: 'r2', sort: 0 },
      { id: 'r1', sort: 1 },
    ]);
    expect(renumberService.main).toHaveBeenCalledWith(ENTITY_ID, txMeta);
  });

  it('reads the rows of the given definition only, through the transaction handle', async () => {
    await handler.main({ definitionId: DEFINITION_ID, rowIds: ['r3', 'r2', 'r1'] }, handlerMeta);

    expect(getRowsService.main).toHaveBeenCalledWith(
      { where: { definitionId: { eq: DEFINITION_ID } } },
      {},
      txMeta,
    );
    expect(updateRowByIdService.main).toHaveBeenCalled();
    for (const [, , meta] of updateRowByIdService.main.mock.calls) {
      expect(meta.repositoryOptions.transaction).toBe(tx);
    }
  });

  it('rejects a definition that does not exist', async () => {
    findDefinitionByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ definitionId: DEFINITION_ID, rowIds: ['r1'] }, handlerMeta),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(updateRowByIdService.main).not.toHaveBeenCalled();
  });

  it.each([
    ['a missing id', ['r1', 'r2']],
    ['a repeated id', ['r1', 'r2', 'r2']],
    ['a row of another definition', ['r1', 'r2', 'foreign']],
    ['an extra id', ['r1', 'r2', 'r3', 'foreign']],
  ])('rejects %s with a translated 400 and writes nothing', async (_name, rowIds) => {
    const rejection = handler.main({ definitionId: DEFINITION_ID, rowIds }, handlerMeta);

    await expect(rejection).rejects.toBeInstanceOf(BadRequestException);
    await expect(rejection).rejects.toMatchObject({
      response: { translation: 'automation.error.rulesEngineReorderListInvalid' },
    });
    expect(updateRowByIdService.main).not.toHaveBeenCalled();
    expect(renumberService.main).not.toHaveBeenCalled();
  });

  it('rejects when a write fails, so the transaction rolls the positions back', async () => {
    updateRowByIdService.main.mockRejectedValueOnce(new Error('update failed'));

    await expect(
      handler.main({ definitionId: DEFINITION_ID, rowIds: ['r2', 'r1', 'r3'] }, handlerMeta),
    ).rejects.toThrow('update failed');

    expect(renumberService.main).not.toHaveBeenCalled();
  });
});
