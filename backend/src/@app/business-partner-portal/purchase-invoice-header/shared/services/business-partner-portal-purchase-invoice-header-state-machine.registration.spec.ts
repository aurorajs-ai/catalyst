import {
  AUTOMATION_STATE_MACHINE_REGISTRAR,
  type AutomationStateMachineDeclaration,
} from '@bridges/automation/state-machine/index.js';
import { Test } from '@nestjs/testing';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ERP_STATUS_FIELD,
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

  const declaredErp = async (): Promise<AutomationStateMachineDeclaration> => {
    await registration.onApplicationBootstrap();
    return registrar.register.mock.calls[1][0];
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

  it('registers one machine per state field at bootstrap under the aggregate name', async () => {
    await registration.onApplicationBootstrap();

    expect(registrar.register).toHaveBeenCalledTimes(2);
    expect(registrar.register.mock.calls[0][0]).toMatchObject({
      entityType: 'BusinessPartnerPortalPurchaseInvoiceHeader',
      field: 'stateId',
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

  it('declares the ten states, each in a declared category with a color and a unique sort', async () => {
    const declaration = await declared();
    const states = allStates(declaration);
    const categoryCodes = declaration.categories.map((c) => c.code);

    expect(sorted(states.map((s) => s.code))).toEqual(
      sorted([
        'RECEIVED',
        'EXTENDING',
        'EXTRACTED',
        'PROCESSING',
        'IN_REVIEW',
        'BLOCKED',
        'APPROVED',
        'SENT',
        'ARCHIVED',
        'ERROR',
      ]),
    );
    expect(states.every((s) => categoryCodes.includes(s.categoryCode))).toBe(true);
    expect(states.every((s) => /^#[0-9a-f]{6}$/i.test(s.color ?? ''))).toBe(true);
    expect(new Set(states.map((s) => s.sort)).size).toBe(10);
  });

  it('names every state in Spanish and English', async () => {
    const declaration = await declared();
    const names = Object.fromEntries(allStates(declaration).map((s) => [s.code, s.nameI18n]));

    expect(names).toEqual({
      RECEIVED: { es: 'Recibida', en: 'Received' },
      EXTENDING: { es: 'Ampliando', en: 'Extending' },
      EXTRACTED: { es: 'Extraída', en: 'Extracted' },
      PROCESSING: { es: 'Procesando', en: 'Processing' },
      IN_REVIEW: { es: 'En revisión', en: 'In review' },
      BLOCKED: { es: 'Bloqueada', en: 'Blocked' },
      APPROVED: { es: 'Aprobada', en: 'Approved' },
      SENT: { es: 'Enviada', en: 'Sent' },
      ARCHIVED: { es: 'Archivada', en: 'Archived' },
      ERROR: { es: 'Error', en: 'Error' },
    });
  });

  it('puts every state in its category', async () => {
    const declaration = await declared();
    const categoryOf = Object.fromEntries(
      allStates(declaration).map((s) => [s.code, s.categoryCode]),
    );

    expect(categoryOf).toEqual({
      RECEIVED: 'ENTRY',
      EXTENDING: 'ENTRY',
      EXTRACTED: 'ENTRY',
      PROCESSING: 'ENTRY',
      IN_REVIEW: 'REVIEW',
      BLOCKED: 'WAITING',
      APPROVED: 'READY_TO_SEND',
      SENT: 'SENT',
      ARCHIVED: 'ARCHIVED',
      ERROR: 'ERROR',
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

  it('declares the initial state and the send cycle as the non-deletable states', async () => {
    const declaration = await declared();

    expect(sorted(declaration.minimumStates.map((s) => s.code))).toEqual(
      sorted(['RECEIVED', 'APPROVED', 'SENT', 'ARCHIVED', 'ERROR']),
    );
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

  it('declares exactly the automatic and manual transitions of the flow', async () => {
    const declaration = await declared();
    const edges = declaration.initialConfiguration!.transitions.map(
      (t) => `${t.fromCode}>${t.toCode}:${t.isAutomatic ? 'auto' : 'manual'}`,
    );

    expect(sorted(edges)).toEqual(
      sorted([
        'RECEIVED>EXTENDING:auto',
        'RECEIVED>EXTRACTED:auto',
        'RECEIVED>IN_REVIEW:auto',
        'RECEIVED>ERROR:auto',
        'EXTENDING>EXTRACTED:auto',
        'EXTENDING>IN_REVIEW:auto',
        'EXTENDING>ERROR:auto',
        'EXTRACTED>PROCESSING:auto',
        'PROCESSING>IN_REVIEW:auto',
        'PROCESSING>BLOCKED:auto',
        'PROCESSING>APPROVED:auto',
        'PROCESSING>ERROR:auto',
        'IN_REVIEW>EXTRACTED:auto',
        'IN_REVIEW>EXTENDING:auto',
        'BLOCKED>APPROVED:auto',
        'APPROVED>SENT:auto',
        'APPROVED>ERROR:auto',
        'SENT>ARCHIVED:auto',
        'IN_REVIEW>EXTRACTED:manual',
        'IN_REVIEW>EXTENDING:manual',
        'ERROR>EXTRACTED:manual',
        'ERROR>EXTENDING:manual',
        'BLOCKED>APPROVED:manual',
      ]),
    );
  });

  it('gives ERROR no automatic exit and two manual exits, to EXTRACTED and to EXTENDING', async () => {
    const declaration = await declared();
    const fromError = declaration
      .initialConfiguration!.transitions.filter((t) => t.fromCode === 'ERROR')
      .map((t) => `${t.toCode}:${t.isAutomatic ? 'auto' : 'manual'}`);

    expect(fromError.sort()).toEqual(['EXTENDING:manual', 'EXTRACTED:manual']);
  });

  it('does not let an invoice skip the pipeline: nothing reaches APPROVED from ERROR, EXTRACTED or RECEIVED', async () => {
    const declaration = await declared();
    const toApproved = declaration
      .initialConfiguration!.transitions.filter((t) => t.toCode === 'APPROVED')
      .map((t) => t.fromCode);

    expect(sorted(toApproved)).toEqual(sorted(['PROCESSING', 'BLOCKED', 'BLOCKED']));
  });

  describe('ERP accounting machine (erpStatusId)', () => {
    it('is declared for the same entity type under its own field', async () => {
      const declaration = await declaredErp();

      expect(declaration).toMatchObject({
        entityType: 'BusinessPartnerPortalPurchaseInvoiceHeader',
        field: 'erpStatusId',
      });
      expect(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ERP_STATUS_FIELD).toBe('erpStatusId');
    });

    it('names, colors and categorizes the four states in Spanish and English', async () => {
      const declaration = await declaredErp();
      const states = allStates(declaration);
      const categoryCodes = declaration.categories.map((c) => c.code);

      expect(Object.fromEntries(states.map((s) => [s.code, [s.nameI18n, s.categoryCode]]))).toEqual(
        {
          PENDING: [{ es: 'Pendiente', en: 'Pending' }, 'PENDING'],
          POSTED: [{ es: 'Contabilizada', en: 'Posted' }, 'POSTED'],
          PAID: [{ es: 'Pagada', en: 'Paid' }, 'PAID'],
          CANCELLED: [{ es: 'Anulada', en: 'Cancelled' }, 'CANCELLED'],
        },
      );
      expect(states.every((s) => categoryCodes.includes(s.categoryCode))).toBe(true);
      expect(states.every((s) => /^#[0-9a-f]{6}$/i.test(s.color ?? ''))).toBe(true);
      expect(new Set(states.map((s) => s.sort)).size).toBe(4);
    });

    it('has PENDING as the only initial and non-deletable state; the other three are seeded once', async () => {
      const declaration = await declaredErp();

      expect(
        allStates(declaration)
          .filter((s) => s.isInitial)
          .map((s) => s.code),
      ).toEqual(['PENDING']);
      expect(declaration.minimumStates.map((s) => s.code)).toEqual(['PENDING']);
      expect(sorted(declaration.initialConfiguration!.states.map((s) => s.code))).toEqual(
        sorted(['POSTED', 'PAID', 'CANCELLED']),
      );
    });

    it('declares exactly five manual transitions with no roles (fail-closed until an admin assigns them)', async () => {
      const declaration = await declaredErp();
      const transitions = declaration.initialConfiguration!.transitions;

      expect(
        sorted(
          transitions.map((t) => `${t.fromCode}>${t.toCode}:${t.isAutomatic ? 'auto' : 'manual'}`),
        ),
      ).toEqual(
        sorted([
          'PENDING>POSTED:manual',
          'PENDING>PAID:manual',
          'PENDING>CANCELLED:manual',
          'POSTED>PAID:manual',
          'POSTED>CANCELLED:manual',
        ]),
      );
      expect(transitions.every((t) => !t.roleIds?.length)).toBe(true);
    });
  });
});
