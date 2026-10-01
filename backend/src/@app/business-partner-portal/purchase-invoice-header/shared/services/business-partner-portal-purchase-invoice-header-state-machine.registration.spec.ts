import {
  AUTOMATION_STATE_MACHINE_REGISTRAR,
  type AutomationStateMachineDeclaration,
} from '@bridges/automation/state-machine/index.js';
import { Test } from '@nestjs/testing';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration,
} from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';

const sorted = (values: string[]): string[] => [...values].sort((a, b) => a.localeCompare(b));

describe('BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration', () => {
  const registrar = { register: vi.fn() };
  let registration: BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration;

  const declared = async (): Promise<AutomationStateMachineDeclaration> => {
    await registration.onApplicationBootstrap();
    return registrar.register.mock.calls[0][0];
  };

  const allStates = (declaration: AutomationStateMachineDeclaration) => [
    ...declaration.minimumStates,
    ...(declaration.initialConfiguration?.states ?? []),
  ];

  beforeEach(async () => {
    vi.clearAllMocks();
    registrar.register.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration,
        { provide: AUTOMATION_STATE_MACHINE_REGISTRAR, useValue: registrar },
      ],
    }).compile();

    registration = moduleRef.get(
      BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration,
    );
  });

  it('registers the machine once at bootstrap under the aggregate name', async () => {
    await registration.onApplicationBootstrap();

    expect(registrar.register).toHaveBeenCalledTimes(1);
    expect(registrar.register.mock.calls[0][0]).toMatchObject({
      entityType: 'BusinessPartnerPortalPurchaseInvoiceHeader',
    });
    expect(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE).toBe(
      'BusinessPartnerPortalPurchaseInvoiceHeader',
    );
  });

  it('declares the seven PRD categories', async () => {
    const declaration = await declared();

    expect(sorted(declaration.categories.map((c) => c.code))).toEqual(
      sorted(['ENTRY', 'REVIEW', 'WAITING', 'READY_TO_SEND', 'SENT', 'ERROR', 'ARCHIVED']),
    );
  });

  it('declares the eleven PRD states, each in a declared category with a color and a unique sort', async () => {
    const declaration = await declared();
    const states = allStates(declaration);
    const categoryCodes = declaration.categories.map((c) => c.code);

    expect(sorted(states.map((s) => s.code))).toEqual(
      sorted([
        'RECEIVED',
        'EXTRACTED',
        'IN_REVIEW',
        'BLOCKED_WITHOUT_SUPPLIER',
        'DUPLICATE',
        'HELD',
        'READY_TO_SEND',
        'PENDING_APPROVAL',
        'SENT_TO_SAP',
        'SEND_ERROR',
        'ARCHIVED',
      ]),
    );
    expect(states.every((s) => categoryCodes.includes(s.categoryCode))).toBe(true);
    expect(states.every((s) => /^#[0-9a-f]{6}$/i.test(s.color ?? ''))).toBe(true);
    expect(new Set(states.map((s) => s.sort)).size).toBe(11);
  });

  it('puts every state in the category the PRD table assigns', async () => {
    const declaration = await declared();
    const categoryOf = Object.fromEntries(
      allStates(declaration).map((s) => [s.code, s.categoryCode]),
    );

    expect(categoryOf).toEqual({
      RECEIVED: 'ENTRY',
      EXTRACTED: 'ENTRY',
      IN_REVIEW: 'REVIEW',
      BLOCKED_WITHOUT_SUPPLIER: 'REVIEW',
      DUPLICATE: 'REVIEW',
      HELD: 'WAITING',
      READY_TO_SEND: 'READY_TO_SEND',
      PENDING_APPROVAL: 'WAITING',
      SENT_TO_SAP: 'SENT',
      SEND_ERROR: 'ERROR',
      ARCHIVED: 'ARCHIVED',
    });
  });

  it('declares exactly one initial state: RECEIVED', async () => {
    const declaration = await declared();

    expect(
      allStates(declaration)
        .filter((s) => s.isInitial)
        .map((s) => s.code),
    ).toEqual(['RECEIVED']);
  });

  it('declares the PRD minimum set as the non-deletable states', async () => {
    const declaration = await declared();

    expect(sorted(declaration.minimumStates.map((s) => s.code))).toEqual(
      sorted(['RECEIVED', 'READY_TO_SEND', 'SENT_TO_SAP', 'SEND_ERROR', 'ARCHIVED']),
    );
  });

  it('declares PENDING_APPROVAL reserved: no transition enters or leaves it', async () => {
    const declaration = await declared();
    const transitions = declaration.initialConfiguration!.transitions;

    expect(allStates(declaration).some((s) => s.code === 'PENDING_APPROVAL')).toBe(true);
    expect(transitions.some((t) => t.toCode === 'PENDING_APPROVAL')).toBe(false);
    expect(transitions.some((t) => t.fromCode === 'PENDING_APPROVAL')).toBe(false);
  });

  it('declares only transitions between declared states', async () => {
    const declaration = await declared();
    const codes = allStates(declaration).map((s) => s.code);

    for (const transition of declaration.initialConfiguration!.transitions) {
      expect(codes).toContain(transition.fromCode);
      expect(codes).toContain(transition.toCode);
    }
  });

  it('declares no role on any transition: a manual one is fail-closed until an admin assigns roles', async () => {
    const declaration = await declared();
    const manual = declaration.initialConfiguration!.transitions.filter((t) => !t.isAutomatic);

    expect(manual.length).toBeGreaterThan(0);
    expect(declaration.initialConfiguration!.transitions.every((t) => !t.roleIds?.length)).toBe(
      true,
    );
  });

  it('declares the PRD retry, release, force and supplier-sync edges in the modes the PRD describes', async () => {
    const declaration = await declared();
    const edges = declaration.initialConfiguration!.transitions.map(
      (t) => `${t.fromCode}>${t.toCode}:${t.isAutomatic ? 'auto' : 'manual'}`,
    );

    expect(edges).toEqual(
      expect.arrayContaining([
        'IN_REVIEW>EXTRACTED:manual',
        'BLOCKED_WITHOUT_SUPPLIER>EXTRACTED:manual',
        'BLOCKED_WITHOUT_SUPPLIER>EXTRACTED:auto',
        'DUPLICATE>EXTRACTED:manual',
        'HELD>READY_TO_SEND:auto',
        'HELD>READY_TO_SEND:manual',
        'SEND_ERROR>READY_TO_SEND:manual',
        'SEND_ERROR>READY_TO_SEND:auto',
      ]),
    );
  });

  it('does not let an invoice skip the pipeline: RECEIVED cannot reach SENT_TO_SAP directly', async () => {
    const declaration = await declared();

    expect(
      declaration.initialConfiguration!.transitions.some(
        (t) => t.fromCode === 'RECEIVED' && t.toCode === 'SENT_TO_SAP',
      ),
    ).toBe(false);
  });
});
