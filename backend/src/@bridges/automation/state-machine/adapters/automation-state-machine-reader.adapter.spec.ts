import { AutomationFindStateMachineMachineService } from '@app/automation/state-machine-machine/index.js';
import { AutomationFindStateMachineStateService } from '@app/automation/state-machine-state/index.js';
import { Test } from '@nestjs/testing';
import { AutomationStateMachineReaderAdapter } from './automation-state-machine-reader.adapter.js';

describe('AutomationStateMachineReaderAdapter', () => {
  const MACHINE_ID = '22222222-2222-4222-8222-222222222222';
  const findMachineService = { main: vi.fn() };
  const findStateService = { main: vi.fn() };

  let adapter: AutomationStateMachineReaderAdapter;

  beforeEach(async () => {
    vi.clearAllMocks();
    findMachineService.main.mockResolvedValue({ id: MACHINE_ID });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationStateMachineReaderAdapter,
        { provide: AutomationFindStateMachineMachineService, useValue: findMachineService },
        { provide: AutomationFindStateMachineStateService, useValue: findStateService },
      ],
    }).compile();

    adapter = moduleRef.get(AutomationStateMachineReaderAdapter);
  });

  it('resolves a state by entity type and code, with its category code', async () => {
    findStateService.main.mockResolvedValue({
      id: 'state-error',
      code: 'ERROR',
      nameI18n: { es: 'Error', en: 'Error' },
      color: null,
      isInitial: false,
      category: { code: 'ERROR_CATEGORY' },
    });

    const snapshot = await adapter.findStateByCode('FixtureStatefulItem', 'ERROR');

    expect(snapshot).toEqual({
      id: 'state-error',
      code: 'ERROR',
      nameI18n: { es: 'Error', en: 'Error' },
      color: null,
      categoryCode: 'ERROR_CATEGORY',
      isInitial: false,
    });
    expect(findMachineService.main.mock.calls[0][0]).toEqual({
      where: { entityType: { eq: 'FixtureStatefulItem' } },
    });
    expect(findStateService.main.mock.calls[0][0]).toEqual({
      where: { machineId: { eq: MACHINE_ID }, code: { eq: 'ERROR' } },
      relations: { category: true },
    });
  });

  it('returns null when the state does not exist', async () => {
    findStateService.main.mockResolvedValue(null);

    await expect(adapter.findStateByCode('FixtureStatefulItem', 'GHOST')).resolves.toBeNull();
  });

  it('returns null, without looking for the state, when no machine is registered', async () => {
    findMachineService.main.mockResolvedValue(null);

    await expect(adapter.findStateByCode('Unknown', 'ERROR')).resolves.toBeNull();
    expect(findStateService.main).not.toHaveBeenCalled();
  });
});
