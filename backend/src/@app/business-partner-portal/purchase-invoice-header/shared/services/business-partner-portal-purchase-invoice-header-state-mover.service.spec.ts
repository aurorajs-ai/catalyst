import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
} from '@bridges/automation/state-machine/index.js';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from './business-partner-portal-purchase-invoice-header-state-entered.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from './business-partner-portal-purchase-invoice-header-state-mover.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const STORED_STATE_ID = '22222222-2222-4222-8222-222222222222';
  const TARGET_STATE_ID = '33333333-3333-4333-8333-333333333333';
  const tx = { marker: 'MOVER_TX' };
  const account = { id: 'account-1', roles: [{ id: 'role-1' }] };
  const state = {
    id: TARGET_STATE_ID,
    code: 'EXTRACTED',
    name: 'EXTRACTED',
    color: null,
    categoryCode: 'ENTRY',
    isInitial: false,
  };

  let sequence: string[];
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const transitioner = { transition: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const stateEnteredService = { main: vi.fn() };
  const db = { transaction: vi.fn() };

  let service: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService;

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    const stored = { id: INVOICE_ID, stateId: STORED_STATE_ID, invoiceNumber: 'PINV-1' };
    const moved = { ...stored, stateId: TARGET_STATE_ID };
    findByIdService.main.mockResolvedValueOnce(stored).mockResolvedValue(moved);
    transitioner.transition.mockImplementation(async () => {
      sequence.push('port');
      return state;
    });
    updateByIdService.main.mockImplementation(async () => {
      sequence.push('update');
    });
    stateEnteredService.main.mockImplementation(async () => {
      sequence.push('stateEntered');
    });
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      sequence.push('begin');
      const result = await callback(tx);
      sequence.push('commit');
      return result;
    });
    stateReader.findStateByCode.mockResolvedValue(state);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateByIdService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
          useValue: stateEnteredService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService);
  });

  it('runs the port and the state write inside one transaction, with the transaction in the repository options', async () => {
    await service.main({
      invoiceId: INVOICE_ID,
      toStateId: TARGET_STATE_ID,
      isAutomatic: false,
      account: account as never,
    });

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(sequence.slice(0, 4)).toEqual(['begin', 'port', 'update', 'commit']);

    const [entityType, itemId, fromStateId, toStateId, isAutomatic, passedAccount, options] =
      transitioner.transition.mock.calls[0];
    expect(entityType).toBe('BusinessPartnerPortalPurchaseInvoiceHeader');
    expect(itemId).toBe(INVOICE_ID);
    expect(fromStateId).toBe(STORED_STATE_ID);
    expect(toStateId).toBe(TARGET_STATE_ID);
    expect(isAutomatic).toBe(false);
    expect(passedAccount).toBe(account);
    expect(options.transaction).toBe(tx);

    const [persisted, , meta] = updateByIdService.main.mock.calls[0];
    expect(persisted).toEqual({ id: INVOICE_ID, stateId: TARGET_STATE_ID });
    expect(meta.repositoryOptions.transaction).toBe(tx);
  });

  it('writes the extra changes of the caller in the same update as the state, inside the transaction', async () => {
    await service.main({
      invoiceId: INVOICE_ID,
      toStateId: TARGET_STATE_ID,
      isAutomatic: false,
      invoiceChanges: { isDuplicateForced: true },
    });

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    const [persisted, , meta] = updateByIdService.main.mock.calls[0];
    expect(persisted).toEqual({
      id: INVOICE_ID,
      stateId: TARGET_STATE_ID,
      isDuplicateForced: true,
    });
    expect(meta.repositoryOptions.transaction).toBe(tx);
  });

  describe('in-transaction callback', () => {
    it('runs with the transaction of the move, after the port and the state write and before the commit', async () => {
      const inTransaction = vi.fn(
        async (meta: { repositoryOptions?: { transaction?: unknown } }) => {
          sequence.push('callback');
          expect(meta.repositoryOptions?.transaction).toBe(tx);
        },
      );

      await service.main({
        invoiceId: INVOICE_ID,
        toStateId: TARGET_STATE_ID,
        isAutomatic: true,
        inTransaction,
      });

      expect(inTransaction).toHaveBeenCalledTimes(1);
      expect(sequence).toEqual(['begin', 'port', 'update', 'callback', 'commit', 'stateEntered']);
    });

    it('rolls the move back when the callback fails: no commit, no StateEntered, the error reaches the caller', async () => {
      await expect(
        service.main({
          invoiceId: INVOICE_ID,
          toStateId: TARGET_STATE_ID,
          isAutomatic: true,
          inTransaction: async () => {
            throw new Error('trace insert failed');
          },
        }),
      ).rejects.toThrow('trace insert failed');

      expect(sequence).not.toContain('commit');
      expect(stateEnteredService.main).not.toHaveBeenCalled();
    });

    it('needs no callback: the plain move is unchanged', async () => {
      await service.main({ invoiceId: INVOICE_ID, toStateId: TARGET_STATE_ID, isAutomatic: true });

      expect(sequence).toEqual(['begin', 'port', 'update', 'commit', 'stateEntered']);
    });
  });

  it('runs StateEntered only after the transaction resolved, with the re-read invoice and the state', async () => {
    const result = await service.main({
      invoiceId: INVOICE_ID,
      toStateId: TARGET_STATE_ID,
      isAutomatic: true,
    });

    expect(sequence).toEqual(['begin', 'port', 'update', 'commit', 'stateEntered']);
    expect(stateEnteredService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: INVOICE_ID, stateId: TARGET_STATE_ID }),
      state,
    );
    expect(result.state).toBe(state);
    expect(result.invoice.stateId).toBe(TARGET_STATE_ID);
  });

  it('passes no account when the system moves the invoice', async () => {
    await service.main({ invoiceId: INVOICE_ID, toStateId: TARGET_STATE_ID, isAutomatic: true });

    const call = transitioner.transition.mock.calls[0];
    expect(call[4]).toBe(true);
    expect(call[5]).toBeNull();
  });

  it('writes nothing and runs no StateEntered when the port rejects', async () => {
    transitioner.transition.mockRejectedValue(new Error('no transition configured'));

    await expect(
      service.main({ invoiceId: INVOICE_ID, toStateId: TARGET_STATE_ID, isAutomatic: false }),
    ).rejects.toThrow('no transition configured');

    expect(updateByIdService.main).not.toHaveBeenCalled();
    expect(stateEnteredService.main).not.toHaveBeenCalled();
  });

  it('throws NotFoundException before opening a transaction when the invoice does not exist', async () => {
    findByIdService.main.mockReset();
    findByIdService.main.mockResolvedValue(null);

    await expect(
      service.main({ invoiceId: INVOICE_ID, toStateId: TARGET_STATE_ID, isAutomatic: true }),
    ).rejects.toThrow(NotFoundException);

    expect(db.transaction).not.toHaveBeenCalled();
  });

  describe('moveTo', () => {
    it('hands an in-transaction callback to the move, so a caller can write with it atomically', async () => {
      const inTransaction = vi.fn(async () => {
        sequence.push('callback');
      });

      await service.moveTo(INVOICE_ID, 'EXTRACTED', undefined, inTransaction);

      expect(inTransaction).toHaveBeenCalledTimes(1);
      expect(sequence).toEqual(['begin', 'port', 'update', 'callback', 'commit', 'stateEntered']);
    });

    it('resolves the state code through the reader and moves in automatic mode', async () => {
      const result = await service.moveTo(INVOICE_ID, 'EXTRACTED');

      expect(stateReader.findStateByCode).toHaveBeenCalledWith(
        'BusinessPartnerPortalPurchaseInvoiceHeader',
        'EXTRACTED',
      );
      const call = transitioner.transition.mock.calls[0];
      expect(call[3]).toBe(TARGET_STATE_ID);
      expect(call[4]).toBe(true);
      expect(call[5]).toBeNull();
      expect(result.state).toBe(state);
    });

    it('throws naming the state when it is not configured, and moves nothing', async () => {
      stateReader.findStateByCode.mockResolvedValue(null);

      await expect(service.moveTo(INVOICE_ID, 'BLOCKED_WITHOUT_SUPPLIER')).rejects.toThrow(
        'State "BLOCKED_WITHOUT_SUPPLIER" is not configured for purchase invoices',
      );

      expect(db.transaction).not.toHaveBeenCalled();
    });
  });
});
