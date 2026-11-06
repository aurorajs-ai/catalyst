import { AutomationFindStateMachineMachineService } from '@app/automation/state-machine-machine/application/find/automation-find-state-machine-machine.service.js';
import { AutomationGetStateMachineStatesService } from '@app/automation/state-machine-state/application/get/automation-get-state-machine-states.service.js';
import {
  CoreGetFallbackLangService,
  CoreGetLangsService,
  CoreI18nEmbeddedService,
} from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import { AutomationRulesEngineStateCodeOptionsService } from './automation-rules-engine-state-code-options.service.js';

type Clause = Record<string, any>;

const machines = [
  { id: 'm-fixture', entityType: 'FixtureStatefulItem' },
  { id: 'm-other', entityType: 'Other' },
];

const state = (
  id: string,
  machineId: string,
  code: string,
  es: string,
  en: string,
  sort: number,
) => ({
  id,
  machineId,
  code,
  nameI18n: { es, en },
  nameI18nSearchText: `${es} ${en}`,
  translatedLocales: ['es', 'en'],
  sort,
});

const states = [
  state('s1', 'm-fixture', 'RECEIVED', 'Recibido', 'Received', 1),
  state('s2', 'm-fixture', 'READY', 'Listo para enviar', 'Ready to send', 2),
  state('s3', 'm-fixture', 'SENT', 'Enviado', 'Sent', 3),
  state('s4', 'm-other', 'RECEIVED', 'Recibido allí', 'Received elsewhere', 1),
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
  const fallbackLangService = { get: vi.fn() };
  let service: AutomationRulesEngineStateCodeOptionsService;

  beforeEach(async () => {
    vi.clearAllMocks();
    fallbackLangService.get.mockResolvedValue({ iso6392: 'es' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationRulesEngineStateCodeOptionsService,
        { provide: AutomationFindStateMachineMachineService, useValue: findMachineService },
        { provide: AutomationGetStateMachineStatesService, useValue: getStatesService },
        CoreI18nEmbeddedService,
        { provide: CoreGetLangsService, useValue: { get: vi.fn() } },
        { provide: CoreGetFallbackLangService, useValue: fallbackLangService },
      ],
    }).compile();

    service = moduleRef.get(AutomationRulesEngineStateCodeOptionsService);
  });

  it('lists the states of the entity machine as code and name, and only those', async () => {
    const options = await service.main('FixtureStatefulItem', { limit: 50 });

    expect(options).toEqual([
      { code: 'RECEIVED', label: 'Recibido' },
      { code: 'READY', label: 'Listo para enviar' },
      { code: 'SENT', label: 'Enviado' },
    ]);
  });

  it('labels each option in the fallback language of the system', async () => {
    fallbackLangService.get.mockResolvedValue({ iso6392: 'en' });

    const options = await service.main('FixtureStatefulItem', { limit: 50 });

    expect(options.map((option) => option.label)).toEqual(['Received', 'Ready to send', 'Sent']);
  });

  it('never returns the states of another machine', async () => {
    const options = await service.main('Other', { limit: 50 });

    expect(options).toEqual([{ code: 'RECEIVED', label: 'Recibido allí' }]);
  });

  it('returns nothing when the entity has no machine', async () => {
    await expect(service.main('Nobody', { limit: 50 })).resolves.toEqual([]);
    expect(getStatesService.main).not.toHaveBeenCalled();
  });

  it('filters by search text over the code and the name in every language, case-insensitively', async () => {
    await expect(service.main('FixtureStatefulItem', { search: 'SE', limit: 50 })).resolves.toEqual(
      [
        { code: 'READY', label: 'Listo para enviar' },
        { code: 'SENT', label: 'Enviado' },
      ],
    );
    // 'enviar' only exists in the Spanish name, 'ready' only in the English one.
    await expect(
      service.main('FixtureStatefulItem', { search: 'enviar', limit: 50 }),
    ).resolves.toEqual([{ code: 'READY', label: 'Listo para enviar' }]);
    await expect(
      service.main('FixtureStatefulItem', { search: 'ready', limit: 50 }),
    ).resolves.toEqual([{ code: 'READY', label: 'Listo para enviar' }]);
  });

  it('searches the derived search-text column, never the name map', async () => {
    await service.main('FixtureStatefulItem', { search: 'x', limit: 50 });

    const { where } = getStatesService.main.mock.calls[0][0];
    const [searchClause] = where.and.filter((clause: Clause) => clause.or);

    expect(searchClause.or).toEqual([
      { code: { iLike: '%x%' } },
      { nameI18nSearchText: { iLike: '%x%' } },
    ]);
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
      { code: 'RECEIVED', label: 'Recibido' },
      { code: 'SENT', label: 'Enviado' },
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
