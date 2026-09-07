import { ConflictException } from '@nestjs/common';

import { BillerCreateInvoiceService, BillerFindInvoiceService } from '@app/biller/invoice';
import { BillerCreateInvoiceLinesService } from '@app/biller/invoice-line';

import {
  BillerBillingInvoiceComposeInput,
  BillerBillingInvoiceComposerService,
} from './biller-billing-invoice-composer.service';

function idempotencyKeyConflict(): ConflictException {
  return new ConflictException({
    translation: 'Errors.UniqueConstraint',
    params: { field: 'idempotencyKey', value: 'run-1:customer-1:202607' },
  });
}

describe('BillerBillingInvoiceComposerService', () => {
  const findInvoiceService = { main: jest.fn() };
  const createInvoiceService = { main: jest.fn() };
  const createInvoiceLinesService = { main: jest.fn() };
  const tx = { execute: jest.fn() };

  let service: BillerBillingInvoiceComposerService;

  function buildInput(overrides: Partial<BillerBillingInvoiceComposeInput> = {}): BillerBillingInvoiceComposeInput {
    return {
      runId: 'run-1',
      customerId: 'customer-1',
      period: '202607',
      periodStart: '2026-07-01',
      periodEnd: '2026-07-31',
      issuedAt: '2026-09-05',
      dueDate: '2026-10-05',
      invoiceNumberFormat: 'FRA-{seq}-{period}',
      draft: { lines: [], netTotal: '0.00', taxTotal: '0.00', grossTotal: '0.00', toRefund: false },
      ...overrides,
    };
  }

  beforeEach(() => {
    jest.resetAllMocks();
    service = new BillerBillingInvoiceComposerService(
      findInvoiceService as never,
      createInvoiceService as never,
      createInvoiceLinesService as never,
    );
  });

  it("composes the invoice number's suffix from the BILLED period, not a clock read (design D5)", async () => {
    // Mutation this catches: deriving the suffix from `new Date()` instead of `input.period` —
    // the spec scenario "The suffix follows the billed period, not the run date" requires a run
    // launched in September for period 202607 to still carry July's suffix.
    findInvoiceService.main.mockResolvedValue(undefined);
    tx.execute.mockResolvedValue({ rows: [{ seq: '42' }] });

    const result = await service.compose(buildInput({ period: '202607' }), {
      repositoryOptions: { transaction: tx },
    } as never);

    expect(result.created).toBe(true);
    expect(result.number).toBe('FRA-0000000042-0726');
    expect(createInvoiceService.main).toHaveBeenCalledWith(
      expect.objectContaining({ number: 'FRA-0000000042-0726', idempotencyKey: 'run-1:customer-1:202607' }),
      expect.anything(),
    );
  });

  it('creates no second invoice and consumes no number when an invoice already exists for this run/customer/period', async () => {
    // Mutation this catches: calling nextval()/creating unconditionally without checking for an
    // existing invoice first — the fast path that avoids burning a sequence value on a sequential
    // (non-racing) retry.
    findInvoiceService.main.mockResolvedValue({ id: 'invoice-existing', number: 'FRA-0000000001-0726' });

    const result = await service.compose(buildInput(), {
      repositoryOptions: { transaction: tx },
    } as never);

    expect(result).toEqual({ invoiceId: 'invoice-existing', number: 'FRA-0000000001-0726', created: false });
    expect(tx.execute).not.toHaveBeenCalled();
    expect(createInvoiceService.main).not.toHaveBeenCalled();
  });

  it('catches an idempotencyKey unique-violation from a concurrent racing insert and completes without throwing', async () => {
    // Mutation this catches: letting the ConflictException propagate (the job would then fail and
    // retry forever) or catching EVERY ConflictException indiscriminately (a genuine number
    // collision — a real bug — must still propagate, not be swallowed).
    findInvoiceService.main
      .mockResolvedValueOnce(undefined) // pre-check: nothing found, proceed
      .mockResolvedValueOnce({ id: 'invoice-raced', number: 'FRA-0000000007-0726' }); // re-query after the race
    tx.execute.mockResolvedValue({ rows: [{ seq: '99' }] });
    createInvoiceService.main.mockRejectedValue(idempotencyKeyConflict());

    const result = await service.compose(buildInput(), {
      repositoryOptions: { transaction: tx },
    } as never);

    expect(result).toEqual({ invoiceId: 'invoice-raced', number: 'FRA-0000000007-0726', created: false });
  });

  it('rethrows a conflict on a field OTHER than idempotencyKey (e.g. a genuine number collision)', async () => {
    // Mutation this catches: swallowing ANY ConflictException — a real number collision (a bug
    // elsewhere) must fail loudly, not be silently treated as an idempotent retry.
    findInvoiceService.main.mockResolvedValueOnce(undefined);
    tx.execute.mockResolvedValue({ rows: [{ seq: '99' }] });
    const numberConflict = new ConflictException({
      translation: 'Errors.UniqueConstraint',
      params: { field: 'number', value: 'FRA-0000000099-0726' },
    });
    createInvoiceService.main.mockRejectedValue(numberConflict);

    await expect(
      service.compose(buildInput(), { repositoryOptions: { transaction: tx } } as never),
    ).rejects.toBe(numberConflict);
  });

  it('creates the invoice lines from the draft when there are any', async () => {
    findInvoiceService.main.mockResolvedValue(undefined);
    tx.execute.mockResolvedValue({ rows: [{ seq: '1' }] });

    await service.compose(
      buildInput({
        draft: {
          lines: [
            {
              concept: 'Annual fee',
              deviceCount: 1,
              quantity: '1.00',
              netAmount: '100.00',
              taxRate: '0.21',
              grossAmount: '121.00',
              sourceRef: 'device-1',
            },
          ],
          netTotal: '100.00',
          taxTotal: '21.00',
          grossTotal: '121.00',
          toRefund: false,
        },
      }),
      { repositoryOptions: { transaction: tx } } as never,
    );

    // Whole-object, not objectContaining. Measured before this assertion existed: replacing
    // `deviceCount`, `taxRate` and `sourceRef` with constants in the mapping passed all 2143
    // tests, and `deviceCount: 1` is the column's own default so the corruption is invisible in
    // the data too. This is the last hop before a customer's printed invoice, so every field the
    // calculator hands over is pinned here.
    const [persistedLines] = createInvoiceLinesService.main.mock.calls[0];

    expect(persistedLines).toEqual([
      {
        id: expect.any(String),
        invoiceId: expect.any(String),
        concept: 'Annual fee',
        deviceId: null,
        deviceCount: 1,
        quantity: 1,
        netAmount: 100,
        taxRate: 0.21,
        grossAmount: 121,
        sourceRef: 'device-1',
        sort: 0,
      },
    ]);
  });

  it('persists each line with the sort of its own position, so the printed order survives', async () => {
    // Mutation this catches: `sort: 0` for every line. The whole point of the calculator emitting
    // its concepts in a fixed order is that the invoice prints them in that order; a constant sort
    // collapses it, and every reader downstream sees an arbitrary order instead. Measured before
    // this test existed: `sort: index` changed to `sort: 0` passed all 249 tests of the module.
    findInvoiceService.main.mockResolvedValue(undefined);
    tx.execute.mockResolvedValue({ rows: [{ seq: '1' }] });

    const line = (concept: string) => ({
      concept,
      deviceCount: 1,
      quantity: '1.00',
      netAmount: '10.00',
      taxRate: '0.21',
      grossAmount: '12.10',
      sourceRef: null,
    });

    await service.compose(
      buildInput({
        draft: {
          lines: [line('Cuota de Servicio'), line('Peajes Autopistas'), line('Cargos adicionales – Soporte')],
          netTotal: '30.00',
          taxTotal: '6.30',
          grossTotal: '36.30',
          toRefund: false,
        },
      }),
      { repositoryOptions: { transaction: tx } } as never,
    );

    const [persistedLines] = createInvoiceLinesService.main.mock.calls[0];

    expect(persistedLines.map((persisted: { concept: string; sort: number }) => [persisted.concept, persisted.sort])).toEqual([
      ['Cuota de Servicio', 0],
      ['Peajes Autopistas', 1],
      ['Cargos adicionales – Soporte', 2],
    ]);
  });

  it('never accepts an externally supplied invoice number — the input type has no such member', () => {
    // Compile-time pin of design D5/spec "A client cannot supply the number": the compose input
    // type structurally has no `number` field, so a caller attempting to set one fails to build.
    // @ts-expect-error — `number` is not a member of BillerBillingInvoiceComposeInput
    const input: BillerBillingInvoiceComposeInput = buildInput({ number: 'FRA-HACKED' });
    expect(input).toBeDefined();
  });
});
