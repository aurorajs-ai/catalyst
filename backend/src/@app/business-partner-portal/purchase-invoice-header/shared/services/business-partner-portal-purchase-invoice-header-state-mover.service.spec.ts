import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.repository.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
} from '@bridges/automation/state-machine/index.js';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from './business-partner-portal-purchase-invoice-header-issue.types.js';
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
  const repository = { findByIdForUpdate: vi.fn() };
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
    repository.findByIdForUpdate.mockResolvedValue({
      id: INVOICE_ID,
      stateId: STORED_STATE_ID,
      issues: ['TAX_ERROR', 'DOUBTFUL_DOCUMENT'],
    });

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
        {
          provide: BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
          useValue: repository,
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

    const [entityType, field, itemId, fromStateId, toStateId, isAutomatic, passedAccount, options] =
      transitioner.transition.mock.calls[0];
    expect(entityType).toBe('BusinessPartnerPortalPurchaseInvoiceHeader');
    expect(field).toBe('stateId');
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

  it('writes isDoubtResolved with the state, like isDuplicateForced', async () => {
    await service.main({
      invoiceId: INVOICE_ID,
      toStateId: TARGET_STATE_ID,
      isAutomatic: false,
      invoiceChanges: { isDoubtResolved: true },
    });

    expect(updateByIdService.main.mock.calls[0][0]).toEqual({
      id: INVOICE_ID,
      stateId: TARGET_STATE_ID,
      isDoubtResolved: true,
    });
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
    expect(call[5]).toBe(true);
    expect(call[6]).toBeNull();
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

  describe('locked read', () => {
    it('does not lock when the caller asks for no guard and no issue change', async () => {
      await service.main({ invoiceId: INVOICE_ID, toStateId: TARGET_STATE_ID, isAutomatic: true });

      expect(repository.findByIdForUpdate).not.toHaveBeenCalled();
    });

    it('moves from the state read under the lock, inside the transaction, when the stored state is the expected one', async () => {
      const result = await service.moveIfIn({
        invoiceId: INVOICE_ID,
        expectedFromStateId: STORED_STATE_ID,
        toStateId: TARGET_STATE_ID,
        isAutomatic: true,
      });

      expect(repository.findByIdForUpdate).toHaveBeenCalledWith(INVOICE_ID, { transaction: tx });
      expect(sequence.slice(0, 4)).toEqual(['begin', 'port', 'update', 'commit']);
      expect(transitioner.transition.mock.calls[0][3]).toBe(STORED_STATE_ID);
      expect(transitioner.transition.mock.calls[0][5]).toBe(true);
      expect(result?.state).toBe(state);
      expect(stateEnteredService.main).toHaveBeenCalledTimes(1);
    });

    it('writes nothing, transitions nothing and enters no state when the locked row is no longer in the expected state', async () => {
      repository.findByIdForUpdate.mockResolvedValue({
        id: INVOICE_ID,
        stateId: 'another-state',
        issues: [],
      });

      const result = await service.moveIfIn({
        invoiceId: INVOICE_ID,
        expectedFromStateId: STORED_STATE_ID,
        toStateId: TARGET_STATE_ID,
        isAutomatic: true,
      });

      expect(result).toBeNull();
      expect(transitioner.transition).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
      expect(stateEnteredService.main).not.toHaveBeenCalled();
    });

    it('resolves the codes through the reader: moveToIfIn reads both states by code', async () => {
      stateReader.findStateByCode.mockImplementation(
        async (_type: string, _field: string, code: string) => ({
          ...state,
          id: code === 'EXTRACTED' ? STORED_STATE_ID : TARGET_STATE_ID,
          code,
        }),
      );

      const result = await service.moveToIfIn(INVOICE_ID, 'EXTRACTED', 'PROCESSING');

      expect(result?.state.id).toBe(TARGET_STATE_ID);
      expect(transitioner.transition.mock.calls[0][4]).toBe(TARGET_STATE_ID);
      expect(transitioner.transition.mock.calls[0][5]).toBe(true);
      expect(transitioner.transition.mock.calls[0][6]).toBeNull();
    });

    describe('moveToIfIn extras', () => {
      beforeEach(() => {
        stateReader.findStateByCode.mockImplementation(
          async (_type: string, _field: string, code: string) => ({
            ...state,
            id: code === 'IN_REVIEW' ? STORED_STATE_ID : TARGET_STATE_ID,
            code,
          }),
        );
      });

      it('writes the invoice changes and the issue changes in the same update as the state', async () => {
        await service.moveToIfIn(INVOICE_ID, 'IN_REVIEW', 'EXTENDING', {
          invoiceChanges: { stepTwoDiscrepancies: [] },
          issueChanges: { remove: [ISSUE.TAX_ERROR] },
        });

        expect(updateByIdService.main.mock.calls[0][0]).toEqual({
          id: INVOICE_ID,
          stateId: TARGET_STATE_ID,
          stepTwoDiscrepancies: [],
          issues: ['DOUBTFUL_DOCUMENT'],
        });
      });

      it('runs a MANUAL transition with the account when one is given, so the roles of the edge are checked', async () => {
        await service.moveToIfIn(INVOICE_ID, 'IN_REVIEW', 'EXTRACTED', {
          account: account as never,
        });

        expect(transitioner.transition.mock.calls[0][5]).toBe(false);
        expect(transitioner.transition.mock.calls[0][6]).toBe(account);
      });

      it('keeps the guard: a row no longer in the expected state is not moved even with extras', async () => {
        repository.findByIdForUpdate.mockResolvedValue({
          id: INVOICE_ID,
          stateId: 'another-state',
          issues: [],
        });

        const result = await service.moveToIfIn(INVOICE_ID, 'IN_REVIEW', 'EXTRACTED', {
          invoiceChanges: { stepTwoDiscrepancies: [] },
        });

        expect(result).toBeNull();
        expect(updateByIdService.main).not.toHaveBeenCalled();
      });
    });
  });

  describe('issue changes', () => {
    it('add and remove are applied to the issues of the row read under the lock, in the same update as the state', async () => {
      await service.main({
        invoiceId: INVOICE_ID,
        toStateId: TARGET_STATE_ID,
        isAutomatic: true,
        issueChanges: { add: [ISSUE.EXTENDING_FAILED], remove: [ISSUE.TAX_ERROR] },
      });

      expect(repository.findByIdForUpdate).toHaveBeenCalledWith(INVOICE_ID, { transaction: tx });
      expect(updateByIdService.main.mock.calls[0][0]).toEqual({
        id: INVOICE_ID,
        stateId: TARGET_STATE_ID,
        issues: ['DOUBTFUL_DOCUMENT', 'EXTENDING_FAILED'],
      });
    });

    it('holds a code once when it is added while already held', async () => {
      await service.main({
        invoiceId: INVOICE_ID,
        toStateId: TARGET_STATE_ID,
        isAutomatic: true,
        issueChanges: { add: [ISSUE.TAX_ERROR] },
      });

      expect(updateByIdService.main.mock.calls[0][0].issues).toEqual([
        'DOUBTFUL_DOCUMENT',
        'TAX_ERROR',
      ]);
    });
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
        'stateId',
        'EXTRACTED',
      );
      const call = transitioner.transition.mock.calls[0];
      expect(call[4]).toBe(TARGET_STATE_ID);
      expect(call[5]).toBe(true);
      expect(call[6]).toBeNull();
      expect(result.state).toBe(state);
    });

    it('throws naming the state when it is not configured, and moves nothing', async () => {
      stateReader.findStateByCode.mockResolvedValue(null);

      await expect(service.moveTo(INVOICE_ID, 'UNKNOWN_STATE')).rejects.toThrow(
        'State "UNKNOWN_STATE" is not configured for purchase invoices',
      );

      expect(db.transaction).not.toHaveBeenCalled();
    });
  });
});
