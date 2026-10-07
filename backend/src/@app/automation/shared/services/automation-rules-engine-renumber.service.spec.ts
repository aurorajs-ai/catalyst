import { AutomationGetRulesEngineDefinitionsService } from '@app/automation/rules-engine-definition/application/get/automation-get-rules-engine-definitions.service.js';
import { AutomationUpdateRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/update/automation-update-rules-engine-definition-by-id.service.js';
import { AutomationGetRulesEngineRulesService } from '@app/automation/rules-engine-rule/application/get/automation-get-rules-engine-rules.service.js';
import { AutomationUpdateRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/update/automation-update-rules-engine-rule-by-id.service.js';
import { Test } from '@nestjs/testing';
import { AutomationRulesEngineRenumberService } from './automation-rules-engine-renumber.service.js';

/**
 * Renumbers one entity after a save, a reorder or a delete (design D4): definition positions
 * become 0..n-1 and every generated rule takes the two-level priority, so gaps and ties never
 * persist. It reads and writes through the caller's transaction handle.
 */
describe('AutomationRulesEngineRenumberService', () => {
  const ENTITY_ID = 'entity-1';
  const txMeta = { timezone: 'UTC', repositoryOptions: { auditing: null, transaction: { tx: 1 } } };

  const getDefinitionsService = { main: vi.fn() };
  const updateDefinitionByIdService = { main: vi.fn() };
  const getRulesService = { main: vi.fn() };
  const updateRuleByIdService = { main: vi.fn() };

  let service: AutomationRulesEngineRenumberService;

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationRulesEngineRenumberService,
        { provide: AutomationGetRulesEngineDefinitionsService, useValue: getDefinitionsService },
        {
          provide: AutomationUpdateRulesEngineDefinitionByIdService,
          useValue: updateDefinitionByIdService,
        },
        { provide: AutomationGetRulesEngineRulesService, useValue: getRulesService },
        { provide: AutomationUpdateRulesEngineRuleByIdService, useValue: updateRuleByIdService },
      ],
    }).compile();

    service = moduleRef.get(AutomationRulesEngineRenumberService);
  });

  const row = (id: string, sort: number) => ({ id, sort, isActive: true });

  it('closes the gap of definition positions and derives every priority from the new order', async () => {
    getDefinitionsService.main.mockResolvedValue([
      { id: 'd3', entityId: ENTITY_ID, sort: 5, rows: [row('r3', 0)] },
      { id: 'd1', entityId: ENTITY_ID, sort: 0, rows: [row('r2', 1), row('r1', 0)] },
    ]);
    getRulesService.main.mockResolvedValue([
      { id: 'rule-1', definitionRowId: 'r1', priority: 10 },
      { id: 'rule-2', definitionRowId: 'r2', priority: 40 },
      { id: 'rule-3', definitionRowId: 'r3', priority: 20 },
    ]);

    await service.main(ENTITY_ID, txMeta);

    expect(updateDefinitionByIdService.main).toHaveBeenCalledTimes(1);
    expect(updateDefinitionByIdService.main).toHaveBeenCalledWith(
      { id: 'd3', sort: 1 },
      undefined,
      txMeta,
    );
    expect(updateRuleByIdService.main.mock.calls.map(([payload]) => payload)).toEqual([
      { id: 'rule-2', priority: 20 },
      { id: 'rule-3', priority: 30 },
    ]);
  });

  it('writes nothing when positions and priorities are already consistent', async () => {
    getDefinitionsService.main.mockResolvedValue([
      { id: 'd1', entityId: ENTITY_ID, sort: 0, rows: [row('r1', 0)] },
      { id: 'd2', entityId: ENTITY_ID, sort: 1, rows: [row('r2', 0)] },
    ]);
    getRulesService.main.mockResolvedValue([
      { id: 'rule-1', definitionRowId: 'r1', priority: 10 },
      { id: 'rule-2', definitionRowId: 'r2', priority: 20 },
    ]);

    await service.main(ENTITY_ID, txMeta);

    expect(updateDefinitionByIdService.main).not.toHaveBeenCalled();
    expect(updateRuleByIdService.main).not.toHaveBeenCalled();
  });

  it('reads only the given entity, through the transaction handle', async () => {
    getDefinitionsService.main.mockResolvedValue([]);
    getRulesService.main.mockResolvedValue([]);

    await service.main(ENTITY_ID, txMeta);

    expect(getDefinitionsService.main).toHaveBeenCalledWith(
      { where: { entityId: { eq: ENTITY_ID } }, relations: { rows: true } },
      {},
      txMeta,
    );
    expect(getRulesService.main).toHaveBeenCalledWith(
      { where: { entityId: { eq: ENTITY_ID } } },
      {},
      txMeta,
    );
  });

  it('passes the transaction handle to every write', async () => {
    getDefinitionsService.main.mockResolvedValue([
      { id: 'd1', entityId: ENTITY_ID, sort: 4, rows: [row('r1', 0)] },
    ]);
    getRulesService.main.mockResolvedValue([{ id: 'rule-1', definitionRowId: 'r1', priority: 99 }]);

    await service.main(ENTITY_ID, txMeta);

    expect(updateDefinitionByIdService.main.mock.calls[0]![2]).toBe(txMeta);
    expect(updateRuleByIdService.main.mock.calls[0]![2]).toBe(txMeta);
  });
});
