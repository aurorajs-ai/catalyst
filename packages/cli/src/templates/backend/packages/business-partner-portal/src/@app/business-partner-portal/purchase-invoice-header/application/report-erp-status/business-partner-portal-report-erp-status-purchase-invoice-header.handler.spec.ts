import { BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-erp-status-reporter.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderHandler } from './business-partner-portal-report-erp-status-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderHandler', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const account = { id: 'sap-account', roles: [{ id: 'role-sap' }] };
  const reported = { id: INVOICE_ID, erpStatusId: 'state-posted', code: 'POSTED' };

  const reporter = { main: vi.fn() };
  let handler: BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    reporter.main.mockResolvedValue(reported);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderHandler,
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService,
          useValue: reporter,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderHandler);
  });

  it('reports with the current account taken from the handler meta and returns the result', async () => {
    const meta = { currentAccount: account, timezone: 'UTC' };

    const result = await handler.main({ id: INVOICE_ID, code: 'POSTED' }, meta as never);

    expect(reporter.main).toHaveBeenCalledWith({
      invoiceId: INVOICE_ID,
      code: 'POSTED',
      account,
      handlerMeta: meta,
    });
    expect(result).toBe(reported);
  });

  it('passes a null account when the caller has none, so the machine fails closed', async () => {
    await handler.main({ id: INVOICE_ID, code: 'POSTED' }, {} as never);

    expect(reporter.main.mock.calls[0][0].account).toBeNull();
  });

  it('lets the rejection of the reporter reach the caller', async () => {
    const conflict = new Error('not sent');
    reporter.main.mockRejectedValue(conflict);

    await expect(handler.main({ id: INVOICE_ID, code: 'POSTED' }, {} as never)).rejects.toBe(
      conflict,
    );
  });
});
