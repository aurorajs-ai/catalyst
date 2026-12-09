import {
  AUTOMATION_STATE_MACHINE_REGISTRAR,
  type AutomationStateMachineDeclaration,
} from '@bridges/automation/state-machine/index.js';
import { Test } from '@nestjs/testing';
import { FixtureStateMachineRegistration } from './fixture-state-machine.registration.js';

describe('FixtureStateMachineRegistration', () => {
  const registrar = { register: vi.fn() };
  let registration: FixtureStateMachineRegistration;

  const declared = async (): Promise<AutomationStateMachineDeclaration> => {
    await registration.onApplicationBootstrap();
    return registrar.register.mock.calls[0][0];
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    registrar.register.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        FixtureStateMachineRegistration,
        { provide: AUTOMATION_STATE_MACHINE_REGISTRAR, useValue: registrar },
      ],
    }).compile();

    registration = moduleRef.get(FixtureStateMachineRegistration);
  });

  it('registers the machine ONCE at bootstrap, through the registrar token', async () => {
    await registration.onApplicationBootstrap();

    expect(registrar.register).toHaveBeenCalledTimes(1);
    expect(registrar.register.mock.calls[0][0]).toMatchObject({
      entityType: 'FixtureStatefulItem',
      field: 'stateId',
    });
  });

  it('declares the categories, minimum states and initial state of the fixture machine', async () => {
    const declaration = await declared();

    expect(
      declaration.categories.map((c) => c.code).sort((a, b) => String(a).localeCompare(String(b))),
    ).toEqual(
      ['ARCHIVED', 'ENTRY', 'ERROR', 'READY', 'SENT', 'WAITING'].sort((a, b) =>
        String(a).localeCompare(String(b)),
      ),
    );
    expect(
      declaration.minimumStates
        .map((s) => s.code)
        .sort((a, b) => String(a).localeCompare(String(b))),
    ).toEqual(
      ['ARCHIVED', 'ERROR', 'READY', 'RECEIVED', 'SENT'].sort((a, b) =>
        String(a).localeCompare(String(b)),
      ),
    );

    const allStates = [
      ...declaration.minimumStates,
      ...(declaration.initialConfiguration?.states ?? []),
    ];
    expect(allStates.filter((s) => s.isInitial).map((s) => s.code)).toEqual(['RECEIVED']);
  });

  it('names every state in Spanish and English', async () => {
    const declaration = await declared();
    const states = [
      ...declaration.minimumStates,
      ...(declaration.initialConfiguration?.states ?? []),
    ];

    expect(Object.fromEntries(states.map((s) => [s.code, s.nameI18n]))).toEqual({
      RECEIVED: { es: 'Recibido', en: 'Received' },
      READY: { es: 'Listo', en: 'Ready' },
      SENT: { es: 'Enviado', en: 'Sent' },
      ERROR: { es: 'Error', en: 'Error' },
      ARCHIVED: { es: 'Archivado', en: 'Archived' },
      PENDING_APPROVAL: { es: 'Pendiente de aprobación', en: 'Pending approval' },
    });
  });

  it('declares PENDING_APPROVAL as a configured state that NO transition targets', async () => {
    const declaration = await declared();
    const configuration = declaration.initialConfiguration!;

    expect(configuration.states).toEqual([
      expect.objectContaining({ code: 'PENDING_APPROVAL', categoryCode: 'WAITING' }),
    ]);
    expect(configuration.transitions.some((t) => t.toCode === 'PENDING_APPROVAL')).toBe(false);
  });

  it('declares ERROR to READY in BOTH modes, with no roles (fail-closed until an admin assigns one)', async () => {
    const declaration = await declared();
    const errorToReady = declaration.initialConfiguration!.transitions.filter(
      (t) => t.fromCode === 'ERROR' && t.toCode === 'READY',
    );

    expect(
      errorToReady.map((t) => t.isAutomatic).sort((a, b) => String(a).localeCompare(String(b))),
    ).toEqual([false, true]);
    expect(errorToReady.every((t) => !t.roleIds?.length)).toBe(true);
  });

  it('declares no SENT to READY transition, so a stale retry after sending is rejected', async () => {
    const declaration = await declared();

    expect(
      declaration.initialConfiguration!.transitions.some(
        (t) => t.fromCode === 'SENT' && t.toCode === 'READY',
      ),
    ).toBe(false);
  });
});
