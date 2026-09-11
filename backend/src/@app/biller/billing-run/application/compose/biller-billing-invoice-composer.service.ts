import type { BillerInvoiceDraft } from '@app/biller/billing-run/domain';
// Deep import: `invoice-line/domain/biller-invoice-line.field-schema.ts:6` →
// `invoice/domain/biller-invoice.field-schema.ts:5` → `@app/biller/billing-run` back.
import { BillerCreateInvoiceLinesService } from '@app/biller/invoice-line/application/create/biller-create-invoice-lines.service';
// Deep import, NOT the `@app/biller/invoice` barrel: invoice's own field-schema
// (`invoice/domain/biller-invoice.field-schema.ts:5`) imports `@app/biller/billing-run` back.
// Reachability from billing-run's own barrel is not fully verified for this file, so this is the
// same conservative call as the billing-period deep import in
// `biller-billing-run-rollup.service.ts`: not worth risking the same DI-cycle boot failure.
import { BillerCreateInvoiceService } from '@app/biller/invoice/application/create/biller-create-invoice.service';
import { BillerFindInvoiceService } from '@app/biller/invoice/application/find/biller-find-invoice.service';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';

/** Minimal raw-SQL surface this service needs from the transaction handle (design D5 Route B). */
interface BillerRawSqlConnection {
  execute(query: unknown): Promise<{ rows: Array<Record<string, unknown>> }>;
}

export interface BillerBillingInvoiceComposeInput {
  runId: string;
  customerId: string;
  period: string; // 'AAAAMM'
  periodStart: string;
  periodEnd: string;
  issuedAt: string;
  dueDate: string;
  invoiceNumberFormat: string;
  draft: BillerInvoiceDraft;
}

export interface BillerBillingInvoiceComposeResult {
  invoiceId: string;
  number: string;
  /** false when this call found an existing invoice for the same idempotency key instead of
   * creating a new one — either via the fast-path pre-check or the race-window catch below. */
  created: boolean;
}

/** True only for a `ConflictException` whose UniqueConstraint violation names `idempotencyKey` —
 * see `sap-ingest-handler.ts`'s `isUniqueConstraintConflict` for the same narrowing pattern. Any
 * OTHER field (e.g. a genuine `number` collision) must propagate as a real error. */
function isIdempotencyKeyConflict(error: unknown): boolean {
  if (!(error instanceof ConflictException)) {
    return false;
  }
  const response = error.getResponse();
  if (typeof response !== 'object' || response === null) {
    return false;
  }
  const body = response as Record<string, unknown>;
  if (body['translation'] !== 'Errors.UniqueConstraint') {
    return false;
  }
  const params = body['params'] as Record<string, unknown> | undefined;
  return params?.['field'] === 'idempotencyKey';
}

/** Zero-padded ten-digit sequence + the MMAA of the BILLED period (design D5) — never the clock. */
function composeInvoiceNumber(format: string, seq: number, billedPeriod: string): string {
  const paddedSeq = String(seq).padStart(10, '0');
  const month = billedPeriod.slice(4, 6);
  const year = billedPeriod.slice(2, 4);
  const suffix = `${month}${year}`;
  return format.replace('{seq}', paddedSeq).replace('{period}', suffix);
}

/**
 * Composes one invoice inside the customer worker's transaction (design D2/D5/D6, tasks 9.4/9.5).
 * The synthetic idempotency key is `runId:customerId:period` (D6) — a relaunch of the same
 * customer job for the same run and period must create no second invoice and consume no
 * additional sequence value in the common (non-racing) case, so a fast-path existence check runs
 * BEFORE the sequence read. The unique index on `idempotencyKey` remains the actual correctness
 * guarantee for the concurrent race window between that check and the insert — caught below.
 */
@Injectable()
export class BillerBillingInvoiceComposerService {
  constructor(
    private readonly findInvoiceService: BillerFindInvoiceService,
    private readonly createInvoiceService: BillerCreateInvoiceService,
    private readonly createInvoiceLinesService: BillerCreateInvoiceLinesService,
  ) {}

  async compose(
    input: BillerBillingInvoiceComposeInput,
    handlerMeta: HandlerMeta,
  ): Promise<BillerBillingInvoiceComposeResult> {
    const idempotencyKey = `${input.runId}:${input.customerId}:${input.period}`;

    const existing = await this.findExisting(idempotencyKey, handlerMeta);
    if (existing) {
      return { invoiceId: existing.id, number: existing.number, created: false };
    }

    const tx = handlerMeta.repositoryOptions?.transaction as BillerRawSqlConnection;
    const seqResult = await tx.execute(sql`select nextval('biller_invoice_number_seq') as seq`);
    const seq = Number(seqResult.rows[0]?.['seq']);
    const number = composeInvoiceNumber(input.invoiceNumberFormat, seq, input.period);
    const invoiceId = uuid();

    try {
      await this.createInvoiceService.main(
        {
          id: invoiceId,
          billingRunId: input.runId,
          customerId: input.customerId,
          period: input.period,
          periodStart: input.periodStart,
          periodEnd: input.periodEnd,
          issuedAt: input.issuedAt,
          dueDate: input.dueDate,
          number,
          idempotencyKey,
          // The domain draft carries decimals as strings (design D4, point 3), but the generated
          // `BillerCreateInvoicePayload` declares them as `number`, so this is the one place the
          // generated boundary forces a JS-number round trip. Measured, not assumed: passing the
          // strings straight through fails to compile with TS2322 against
          // `@app/biller/invoice/application/biller-invoice.payload-types.ts:20`. (The GraphQL
          // type is NOT the constraint — `GraphQLFloat` is an alias of `any`.) No value is lost
          // at scale 2, but the truncation is silent, so widening those payload types belongs in
          // the generator before the calculator starts returning real precision.
          netTotal: Number(input.draft.netTotal),
          taxTotal: Number(input.draft.taxTotal),
          grossTotal: Number(input.draft.grossTotal),
          toRefund: input.draft.toRefund,
        },
        handlerMeta,
      );
    } catch (error) {
      if (isIdempotencyKeyConflict(error)) {
        const raced = await this.findExisting(idempotencyKey, handlerMeta);
        return { invoiceId: raced?.id ?? '', number: raced?.number ?? '', created: false };
      }
      throw error;
    }

    if (input.draft.lines.length > 0) {
      await this.createInvoiceLinesService.main(
        input.draft.lines.map((line, index) => ({
          id: uuid(),
          invoiceId,
          concept: line.concept,
          deviceId: null,
          deviceCount: line.deviceCount,
          // Same generated-payload constraint as the invoice totals above.
          quantity: Number(line.quantity),
          netAmount: Number(line.netAmount),
          taxRate: Number(line.taxRate),
          grossAmount: Number(line.grossAmount),
          sourceRef: line.sourceRef,
          sort: index,
        })),
        handlerMeta,
      );
    }

    return { invoiceId, number, created: true };
  }

  private async findExisting(
    idempotencyKey: string,
    handlerMeta: HandlerMeta,
  ): Promise<{ id: string; number: string } | undefined> {
    return this.findInvoiceService.main(
      { where: { idempotencyKey: { eq: idempotencyKey } } },
      undefined,
      handlerMeta,
    );
  }
}
