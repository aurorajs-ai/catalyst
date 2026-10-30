import { AutomationGetRulesEngineDefinitionsService } from '@app/automation/rules-engine-definition/application/get/automation-get-rules-engine-definitions.service.js';
import { AutomationUpdateRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/update/automation-update-rules-engine-definition-by-id.service.js';
import { AutomationRulesEngineRenumberService } from '@app/automation/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AutomationReorderRulesEngineDefinitionHandler } from './automation-reorder-rules-engine-definition.handler.js';

/**
 * Reordering the definitions of an entity (specs/rules-engine-decision-tables: "Definitions and
 * rows are reordered atomically"): the new positions are stored and the whole entity renumbered in
 * one transaction, and a list that is not exactly the current set is rejected before any write.
 */
describe('AutomationReorderRulesEngineDefinitionHandler', () => {
  const ENTITY_ID = 'entity-1';
  const tx = { marker: 'FAKE_TX_HANDLE' };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const txMeta = {
    ...handlerMeta,
    repositoryOptions: { ...handlerMeta.repositoryOptions, transaction: tx },
  };

  const db = { transaction: vi.fn() };
  const getDefinitionsService = { main: vi.fn() };
  const updateDefinitionByIdService = { main: vi.fn() };
  const renumberService = { main: vi.fn() };

  let handler: AutomationReorderRulesEngineDefinitionHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) =>
      callback(tx),
    );
    getDefinitionsService.main.mockResolvedValue([
      { id: 'd1', sort: 0 },
      { id: 'd2', sort: 1 },
      { id: 'd3', sort: 2 },
    ]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationReorderRulesEngineDefinitionHandler,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AutomationGetRulesEngineDefinitionsService, useValue: getDefinitionsService },
        {
          provide: AutomationUpdateRulesEngineDefinitionByIdService,
          useValue: updateDefinitionByIdService,
        },
        { provide: AutomationRulesEngineRenumberService, useValue: renumberService },
      ],
    }).compile();

    handler = moduleRef.get(AutomationReorderRulesEngineDefinitionHandler);
  });

  it('stores the new positions of the definitions that moved and renumbers the entity, in one transaction', async () => {
    const result = await handler.main(
      { entityId: ENTITY_ID, definitionIds: ['d3', 'd1', 'd2'] },
      handlerMeta,
    );

    expect(result).toBe(true);
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(updateDefinitionByIdService.main.mock.calls.map(([payload]) => payload)).toEqual([
      { id: 'd3', sort: 0 },
      { id: 'd1', sort: 1 },
      { id: 'd2', sort: 2 },
    ]);
    expect(renumberService.main).toHaveBeenCalledWith(ENTITY_ID, txMeta);
  });

  it('skips the definitions whose position does not change', async () => {
    await handler.main({ entityId: ENTITY_ID, definitionIds: ['d1', 'd3', 'd2'] }, handlerMeta);

    expect(updateDefinitionByIdService.main.mock.calls.map(([payload]) => payload)).toEqual([
      { id: 'd3', sort: 1 },
      { id: 'd2', sort: 2 },
    ]);
  });

  it('reads the definitions of the given entity only, and hands the transaction to every call', async () => {
    await handler.main({ entityId: ENTITY_ID, definitionIds: ['d2', 'd1', 'd3'] }, handlerMeta);

    expect(getDefinitionsService.main).toHaveBeenCalledWith(
      { where: { entityId: { eq: ENTITY_ID } } },
      {},
      txMeta,
    );
    expect(updateDefinitionByIdService.main).toHaveBeenCalled();
    for (const [, , meta] of updateDefinitionByIdService.main.mock.calls) {
      expect(meta.repositoryOptions.transaction).toBe(tx);
    }
  });

  it.each([
    ['a missing id', ['d1', 'd2']],
    ['a repeated id', ['d1', 'd2', 'd2']],
    ['an id of another entity', ['d1', 'd2', 'foreign']],
    ['an extra id', ['d1', 'd2', 'd3', 'foreign']],
  ])('rejects %s with a translated 400 and writes nothing', async (_name, definitionIds) => {
    const rejection = handler.main({ entityId: ENTITY_ID, definitionIds }, handlerMeta);

    await expect(rejection).rejects.toBeInstanceOf(BadRequestException);
    await expect(rejection).rejects.toMatchObject({
      response: { translation: 'automation.error.rulesEngineReorderListInvalid' },
    });
    expect(updateDefinitionByIdService.main).not.toHaveBeenCalled();
    expect(renumberService.main).not.toHaveBeenCalled();
  });

  it('rejects when a write fails, so the transaction rolls the positions back', async () => {
    updateDefinitionByIdService.main.mockRejectedValueOnce(new Error('update failed'));

    await expect(
      handler.main({ entityId: ENTITY_ID, definitionIds: ['d3', 'd1', 'd2'] }, handlerMeta),
    ).rejects.toThrow('update failed');

    expect(renumberService.main).not.toHaveBeenCalled();
  });
});
