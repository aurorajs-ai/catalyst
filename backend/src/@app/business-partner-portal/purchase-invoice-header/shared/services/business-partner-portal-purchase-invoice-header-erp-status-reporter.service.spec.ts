import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.repository.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
} from '@bridges/automation/state-machine/index.js';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService } from './business-partner-portal-purchase-invoice-header-erp-status-reporter.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const SENT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const ARCHIVED_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const APPROVED_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const PENDING_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const POSTED_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  const PAID_ID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
  const tx = { marker: 'ERP_TX' };
  const account = { id: 'sap-account', roles: [{ id: 'role-sap' }] };
  const ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoiceHeader';

  const snapshot = (id: string, code: string) => ({
    id,
    code,
    name: code,
    color: null,
    categoryCode: code,
    isInitial: false,
  });
  const statesByKey: Record<string, ReturnType<typeof snapshot>> = {
    'stateId:SENT': snapshot(SENT_ID, 'SENT'),
    'stateId:ARCHIVED': snapshot(ARCHIVED_ID, 'ARCHIVED'),
    'erpStatusId:PENDING': snapshot(PENDING_ID, 'PENDING'),
    'erpStatusId:POSTED': snapshot(POSTED_ID, 'POSTED'),
    'erpStatusId:PAID': snapshot(PAID_ID, 'PAID'),
  };

  let sequence: string[];
  const repository = { findByIdForUpdate: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const transitioner = { enter: vi.fn(), transition: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const db = { transaction: vi.fn() };

  let service: BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService;

  const report = (code: string, withAccount: unknown = account) =>
    service.main({
      invoiceId: INVOICE_ID,
      code,
      account: withAccount as never,
      handlerMeta: { timezone: 'UTC' },
    });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    repository.findByIdForUpdate.mockResolvedValue({
      id: INVOICE_ID,
      stateId: ARCHIVED_ID,
      erpStatusId: null,
    });
    stateReader.findStateByCode.mockImplementation(
      async (_entityType: string, field: string, code: string) =>
        statesByKey[`${field}:${code}`] ?? null,
    );
    transitioner.enter.mockImplementation(async () => {
      sequence.push('enter');
      return statesByKey['erpStatusId:PENDING'];
    });
    transitioner.transition.mockImplementation(
      async (_e: string, _f: string, _i: string, _from: string, toStateId: string) => {
        sequence.push('transition');
        return Object.values(statesByKey).find((state) => state.id === toStateId);
      },
    );
    updateByIdService.main.mockImplementation(async () => {
      sequence.push('update');
    });
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      sequence.push('begin');
      const result = await callback(tx);
      sequence.push('commit');
      return result;
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService,
        {
          provide: BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
          useValue: repository,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateByIdService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService);
  });

  it('on the first report enters PENDING and moves to the reported code in ONE transaction, with the account in both history rows', async () => {
    const result = await report('POSTED');

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(sequence).toEqual(['begin', 'enter', 'transition', 'update', 'commit']);
    expect(transitioner.enter).toHaveBeenCalledWith(
      ENTITY_TYPE,
      'erpStatusId',
      INVOICE_ID,
      account,
      expect.objectContaining({ transaction: tx }),
    );
    expect(transitioner.transition).toHaveBeenCalledWith(
      ENTITY_TYPE,
      'erpStatusId',
      INVOICE_ID,
      PENDING_ID,
      POSTED_ID,
      false,
      account,
      expect.objectContaining({ transaction: tx }),
    );
    expect(result).toEqual({ id: INVOICE_ID, erpStatusId: POSTED_ID, code: 'POSTED' });
  });

  it('writes only erpStatusId, in the transaction, and never stateId', async () => {
    await report('POSTED');

    const [payload, constraint, handlerMeta] = updateByIdService.main.mock.calls[0];
    expect(payload).toEqual({ id: INVOICE_ID, erpStatusId: POSTED_ID });
    expect(constraint).toBeUndefined();
    expect(handlerMeta.repositoryOptions.transaction).toBe(tx);
  });

  it('locks the row inside the transaction and reads the machine states outside of it', async () => {
    await report('POSTED');

    expect(repository.findByIdForUpdate).toHaveBeenCalledWith(INVOICE_ID, { transaction: tx });
    expect(Math.max(...stateReader.findStateByCode.mock.invocationCallOrder)).toBeLessThan(
      db.transaction.mock.invocationCallOrder[0],
    );
  });

  it('from a stored ERP state does not enter again and moves from it', async () => {
    repository.findByIdForUpdate.mockResolvedValue({
      id: INVOICE_ID,
      stateId: SENT_ID,
      erpStatusId: POSTED_ID,
    });

    await report('PAID');

    expect(transitioner.enter).not.toHaveBeenCalled();
    expect(transitioner.transition).toHaveBeenCalledWith(
      ENTITY_TYPE,
      'erpStatusId',
      INVOICE_ID,
      POSTED_ID,
      PAID_ID,
      false,
      account,
      expect.anything(),
    );
  });

  it('accepts an invoice in SENT as well as in ARCHIVED', async () => {
    repository.findByIdForUpdate.mockResolvedValue({
      id: INVOICE_ID,
      stateId: SENT_ID,
      erpStatusId: null,
    });

    await expect(report('POSTED')).resolves.toMatchObject({ code: 'POSTED' });
  });

  it('rejects an invoice that is neither SENT nor ARCHIVED, touching nothing', async () => {
    repository.findByIdForUpdate.mockResolvedValue({
      id: INVOICE_ID,
      stateId: APPROVED_ID,
      erpStatusId: null,
    });

    const error = await report('POSTED').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toMatchObject({
      statusCode: 409,
      translation: 'business-partner-portal.error.purchaseInvoiceErpStatusNeedsSent',
    });
    expect(transitioner.enter).not.toHaveBeenCalled();
    expect(transitioner.transition).not.toHaveBeenCalled();
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects an unknown code on a SENT or ARCHIVED invoice, writing nothing', async () => {
    const error = await report('REFUNDED').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toMatchObject({
      statusCode: 409,
      translation: 'business-partner-portal.error.purchaseInvoiceErpStatusUnknown',
      params: { code: 'REFUNDED' },
    });
    expect(sequence).toEqual(['begin']);
    expect(transitioner.enter).not.toHaveBeenCalled();
    expect(transitioner.transition).not.toHaveBeenCalled();
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('answers NeedsSent, not Unknown, for an unknown code on an invoice in another state', async () => {
    repository.findByIdForUpdate.mockResolvedValue({
      id: INVOICE_ID,
      stateId: APPROVED_ID,
      erpStatusId: null,
    });

    const error = await report('REFUNDED').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toMatchObject({
      statusCode: 409,
      translation: 'business-partner-portal.error.purchaseInvoiceErpStatusNeedsSent',
    });
  });

  it('answers 404, not Unknown, for an unknown code on a missing invoice', async () => {
    repository.findByIdForUpdate.mockResolvedValue(undefined);

    await expect(report('REFUNDED')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('answers 404 for a missing invoice', async () => {
    repository.findByIdForUpdate.mockResolvedValue(undefined);

    await expect(report('POSTED')).rejects.toBeInstanceOf(NotFoundException);
    expect(transitioner.enter).not.toHaveBeenCalled();
  });

  it('lets a rejection of the port reach the caller and writes nothing after it', async () => {
    const rejection = new Error('transition not allowed');
    transitioner.transition.mockRejectedValue(rejection);

    await expect(report('POSTED')).rejects.toBe(rejection);
    expect(updateByIdService.main).not.toHaveBeenCalled();
    expect(sequence).not.toContain('commit');
  });

  it('forwards a missing account as null, so the port rejects the manual transition', async () => {
    await report('POSTED', null);

    expect(transitioner.enter.mock.calls[0][3]).toBeNull();
    expect(transitioner.transition.mock.calls[0][6]).toBeNull();
  });
});
