import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.js';
import { BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.js';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/index.js';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler } from './business-partner-portal-reprocess-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const STATES: Record<string, string> = {
    EXTRACTED: 'state-extracted',
    EXTENDING: 'state-extending',
    IN_REVIEW: 'state-in-review',
    ERROR: 'state-error',
    APPROVED: 'state-approved',
    BLOCKED: 'state-blocked',
  };
  const account = { id: 'account-1', roles: [{ id: 'role-1' }] };
  const moved = { id: INVOICE_ID, stateId: 'moved' };

  const findByIdService = { main: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const transitionHandler = { main: vi.fn() };
  const routingService = { main: vi.fn() };
  let handler: BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler;

  const invoiceIn = (stateCode: string, issues: string[] = []) =>
    findByIdService.main.mockResolvedValue({
      id: INVOICE_ID,
      stateId: STATES[stateCode],
      issues,
    });
  const reprocess = (meta: object = { currentAccount: account }) =>
    handler.main({ id: INVOICE_ID }, meta as never);

  beforeEach(async () => {
    vi.clearAllMocks();
    stateReader.findStateByCode.mockImplementation(
      async (_type: string, _field: string, code: string) => ({
        id: STATES[code],
        code,
      }),
    );
    transitionHandler.main.mockResolvedValue(moved);
    routingService.main.mockResolvedValue({ invoice: moved, state: { code: 'EXTRACTED' } });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
        {
          provide: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler,
          useValue: transitionHandler,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService,
          useValue: routingService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler);
  });

  it('moves an IN_REVIEW invoice holding EXTENDING_FAILED to EXTENDING (repeat step 2)', async () => {
    invoiceIn('IN_REVIEW', ['EXTENDING_FAILED', 'WITHOUT_SUPPLIER']);

    await reprocess();

    expect(transitionHandler.main).toHaveBeenCalledTimes(1);
    expect(transitionHandler.main.mock.calls[0][0]).toEqual({
      id: INVOICE_ID,
      toStateId: STATES.EXTENDING,
    });
  });

  describe('an invoice in review without EXTENDING_FAILED, or in error', () => {
    it.each([
      ['IN_REVIEW', ['TAX_ERROR', 'DUPLICATED']],
      ['IN_REVIEW', []],
      ['ERROR', ['TIMEOUT']],
      ['ERROR', ['SEND_ERP_ERROR']],
    ])(
      'goes through the shared routine from %s: identify, decide step 2 again, move to EXTENDING or EXTRACTED (issues %j)',
      async (stateCode, issues) => {
        invoiceIn(stateCode, issues);

        await reprocess();

        expect(routingService.main).toHaveBeenCalledTimes(1);
        expect(routingService.main.mock.calls[0][0]).toMatchObject({
          invoiceId: INVOICE_ID,
          fromStateCode: stateCode,
          origin: 'RE_IDENTIFICATION',
        });
        expect(transitionHandler.main).not.toHaveBeenCalled();
      },
    );

    it('runs the routine with the current account, so the roles of the manual edge are checked', async () => {
      invoiceIn('IN_REVIEW');

      await reprocess();

      expect(routingService.main.mock.calls[0][0].account).toBe(account);
    });

    it('keeps clearing what a manual reprocess clears: the person-owned issues, TIMEOUT, SEND_ERP_ERROR and the discrepancies', async () => {
      invoiceIn('ERROR', ['TIMEOUT']);

      await reprocess();

      const { changes } = routingService.main.mock.calls[0][0];
      expect(changes.invoiceChanges).toEqual({ stepTwoDiscrepancies: [] });
      expect(changes.issueChanges.remove).toEqual(
        expect.arrayContaining([
          'DOUBTFUL_DOCUMENT',
          'EXTRACTION_FAILED',
          'EXTENDING_FAILED',
          'TIMEOUT',
          'SEND_ERP_ERROR',
        ]),
      );
    });

    it('sends an invoice in review with an open doubt through the routine too: the routine decides EXTENDING and step 2 sets DOUBTFUL_DOCUMENT again', async () => {
      invoiceIn('IN_REVIEW', ['DOUBTFUL_DOCUMENT', 'TAX_ERROR']);

      await reprocess();

      expect(routingService.main).toHaveBeenCalledTimes(1);
      expect(routingService.main.mock.calls[0][0]).toMatchObject({
        fromStateCode: 'IN_REVIEW',
        origin: 'RE_IDENTIFICATION',
      });
      // The reprocess clears the doubt issue as any manual entry does; it is step 2, which ends an
      // invoice whose doubt is still open in review, that puts it back.
      expect(routingService.main.mock.calls[0][0].changes.issueChanges.remove).toContain(
        'DOUBTFUL_DOCUMENT',
      );
    });

    it('never opens nor closes the doubt: no change of a reprocess carries doubtAcceptedAt', async () => {
      invoiceIn('IN_REVIEW', ['DOUBTFUL_DOCUMENT']);

      await reprocess();

      const { changes } = routingService.main.mock.calls[0][0];
      expect(changes.invoiceChanges).not.toHaveProperty('doubtAcceptedAt');
    });

    it('returns the invoice the routine left', async () => {
      invoiceIn('IN_REVIEW');

      expect(await reprocess()).toBe(moved);
    });

    it('answers 409 when the invoice left its state before the move: the routine answers null and nothing was written', async () => {
      invoiceIn('ERROR', ['TIMEOUT']);
      routingService.main.mockResolvedValue(null);

      const rejection = await reprocess().catch((error: unknown) => error);

      expect(rejection).toBeInstanceOf(ConflictException);
      expect((rejection as ConflictException).getResponse()).toMatchObject({
        translation: 'business-partner-portal.error.purchaseInvoiceNotReprocessable',
      });
    });

    it('lets the refusal of the move reach the caller (the account holds no role on the edge)', async () => {
      invoiceIn('IN_REVIEW');
      routingService.main.mockRejectedValue(new Error('role not allowed'));

      await expect(reprocess()).rejects.toThrow('role not allowed');
    });
  });

  it('never takes the direct repeat of step 2 from ERROR: the issue only decides inside IN_REVIEW', async () => {
    invoiceIn('ERROR', ['EXTENDING_FAILED']);

    await reprocess();

    expect(transitionHandler.main).not.toHaveBeenCalled();
    expect(routingService.main).toHaveBeenCalledTimes(1);
  });

  it.each(['APPROVED', 'BLOCKED', 'EXTRACTED'])(
    'answers 409 before writing anything when the invoice is in %s',
    async (stateCode) => {
      invoiceIn(stateCode);

      const rejection = await reprocess().catch((error: unknown) => error);

      expect(rejection).toBeInstanceOf(ConflictException);
      expect((rejection as ConflictException).getResponse()).toMatchObject({
        statusCode: 409,
        translation: 'business-partner-portal.error.purchaseInvoiceNotReprocessable',
      });
      expect(transitionHandler.main).not.toHaveBeenCalled();
    },
  );

  it('runs the transition with the current account and in manual mode: the role of the edge is checked, never automatic', async () => {
    invoiceIn('IN_REVIEW', ['EXTENDING_FAILED']);
    const meta = { currentAccount: account, timezone: 'Europe/Madrid' };

    await reprocess(meta);

    expect(transitionHandler.main).toHaveBeenCalledWith(expect.anything(), meta);
    expect(transitionHandler.main.mock.calls[0]).toHaveLength(2);
  });

  it('returns the invoice the transition returns', async () => {
    invoiceIn('IN_REVIEW', ['EXTENDING_FAILED']);

    expect(await reprocess()).toBe(moved);
  });

  it('lets the refusal of the transition reach the caller (the account holds no role on the edge)', async () => {
    invoiceIn('IN_REVIEW', ['EXTENDING_FAILED']);
    transitionHandler.main.mockRejectedValue(new Error('role not allowed'));

    await expect(reprocess()).rejects.toThrow('role not allowed');
  });

  it('throws NotFoundException when the invoice does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(reprocess()).rejects.toBeInstanceOf(NotFoundException);
    expect(transitionHandler.main).not.toHaveBeenCalled();
  });
});
