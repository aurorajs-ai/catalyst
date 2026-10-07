import { AutomationFindStateMachineMachineService } from '@app/automation/state-machine-machine/application/find/automation-find-state-machine-machine.service.js';
import { AutomationGetStateMachineStatesService } from '@app/automation/state-machine-state/application/get/automation-get-state-machine-states.service.js';
import { Test } from '@nestjs/testing';
import { AutomationRulesEngineStateCodeOptionsService } from './automation-rules-engine-state-code-options.service.js';

type Clause = Record<string, any>;

const machines = [
  { id: 'm-fixture', entityType: 'FixtureStatefulItem' },
  { id: 'm-other', entityType: 'Other' },
];

const states = [
  { id: 's1', machineId: 'm-fixture', code: 'RECEIVED', name: 'Received', sort: 1 },
  { id: 's2', machineId: 'm-fixture', code: 'READY', name: 'Ready to send', sort: 2 },
  { id: 's3', machineId: 'm-fixture', code: 'SENT', name: 'Sent', sort: 3 },
  { id: 's4', machineId: 'm-other', code: 'RECEIVED', name: 'Received elsewhere', sort: 1 },
];

/** Evaluates only the clauses the service is allowed to send: `eq`, `in`, `iLike`, `and`, `or`. */
function matches(row: Clause, where: Clause): boolean {
  return Object.entries(where).every(([key, condition]) => {
    if (key === 'and') return (condition as Clause[]).every((part) => matches(row, part));
    if (key === 'or') return (condition as Clause[]).some((part) => matches(row, part));
    if ('eq' in condition) return row[key] === condition.eq;
    if ('in' in condition) return condition.in.includes(row[key]);
    if ('iLike' in condition) {
      const pattern = new RegExp(
        `^${String(condition.iLike)
          .replace(/\\(.)/g, (_m, char: string) => `[${char}]`)
          .replace(/%/g, '.*')
          .replace(/_/g, '.')}$`,
        'i',
      );

      return pattern.test(row[key]);
    }

    throw new Error(`Unexpected clause on "${key}"`);
  });
}

describe('AutomationRulesEngineStateCodeOptionsService', () => {
  const findMachineService = {
    main: vi.fn(async (query: { where: Clause }) =>
      machines.find((machine) => matches(machine, query.where)),
    ),
  };
  const getStatesService = {
    main: vi.fn(async (query: { where: Clause; limit?: number }) =>
      states.filter((state) => matches(state, query.where)).slice(0, query.limit),
    ),
  };
  let service: AutomationRulesEngineStateCodeOptionsService;

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationRulesEngineStateCodeOptionsService,
        { provide: AutomationFindStateMachineMachineService, useValue: findMachineService },
        { provide: AutomationGetStateMachineStatesService, useValue: getStatesService },
      ],
    }).compile();

    service = moduleRef.get(AutomationRulesEngineStateCodeOptionsService);
  });

  it('lists the states of the entity machine as code and name, and only those', async () => {
    const options = await service.main('FixtureStatefulItem', { limit: 50 });

    expect(options).toEqual([
      { code: 'RECEIVED', label: 'Received' },
      { code: 'READY', label: 'Ready to send' },
      { code: 'SENT', label: 'Sent' },
    ]);
  });

  it('never returns the states of another machine', async () => {
    const options = await service.main('Other', { limit: 50 });

    expect(options).toEqual([{ code: 'RECEIVED', label: 'Received elsewhere' }]);
  });

  it('returns nothing when the entity has no machine', async () => {
    await expect(service.main('Nobody', { limit: 50 })).resolves.toEqual([]);
    expect(getStatesService.main).not.toHaveBeenCalled();
  });

  it('filters by search text over the code and the name, case-insensitively', async () => {
    await expect(service.main('FixtureStatefulItem', { search: 'SE', limit: 50 })).resolves.toEqual(
      [
        { code: 'READY', label: 'Ready to send' },
        { code: 'SENT', label: 'Sent' },
      ],
    );
  });

  it('treats the wildcard characters of the search text as plain text', async () => {
    await expect(service.main('FixtureStatefulItem', { search: '%', limit: 50 })).resolves.toEqual(
      [],
    );
    await expect(
      service.main('FixtureStatefulItem', { search: 'R_ADY', limit: 50 }),
    ).resolves.toEqual([]);
  });

  it('resolves exactly the requested codes, in the machine of the entity', async () => {
    await expect(
      service.main('FixtureStatefulItem', { codes: ['SENT', 'RECEIVED', 'UNKNOWN'], limit: 50 }),
    ).resolves.toEqual([
      { code: 'RECEIVED', label: 'Received' },
      { code: 'SENT', label: 'Sent' },
    ]);
  });

  it('passes the limit to the query and orders by the position of the state', async () => {
    const options = await service.main('FixtureStatefulItem', { limit: 2 });

    expect(options).toHaveLength(2);
    expect(getStatesService.main.mock.calls[0][0]).toMatchObject({
      limit: 2,
      order: [{ field: 'sort', dir: 'asc' }],
    });
  });

  it('returns only code and label of each state', async () => {
    const [option] = await service.main('FixtureStatefulItem', { limit: 1 });

    expect(Object.keys(option).sort()).toEqual(['code', 'label']);
  });
});
