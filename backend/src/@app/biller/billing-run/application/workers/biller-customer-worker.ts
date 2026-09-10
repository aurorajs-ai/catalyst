import { BillerBillingRunStageStageEnum } from '@api/graphql';
import {
  BillerFindBillingRunByIdService,
  BillerUpdateAndIncrementBillingRunsService,
} from '@app/biller/billing-run';
// Deep-path imports, NOT the `@app/biller/billing-run-error` barrel: billing-run-error's own
// field-schema (`billing-run-error/domain/biller-billing-run-error.field-schema.ts:5`) imports
// `@app/biller/billing-run` back. Reachability from billing-run's own barrel is not fully verified
// for this worker, so this is the same conservative call as the billing-period deep import in
// `biller-billing-run-rollup.service.ts`.
import { BillerGetBillingRunErrorsService } from '@app/biller/billing-run-error/application/get/biller-get-billing-run-errors.service';
import { BillerUpdateBillingRunErrorsService } from '@app/biller/billing-run-error/application/update/biller-update-billing-run-errors.service';
import { BillerCalculateInvoiceService } from '@app/biller/billing-run/application/calculate';
import { BillerBillingInvoiceComposerService } from '@app/biller/billing-run/application/compose';
import type { BillerBillingInput } from '@app/biller/billing-run/domain';
import {
  BillerBillingRunRemittanceSettlementService,
  BillerBillingRunRollupService,
  BillerBillingRunStageProgressService,
  billerDerivePeriodBounds,
} from '@app/biller/billing-run/shared';
import { BillerGetChargesService, BillerUpdateChargesService } from '@app/biller/charge';
import { BillerFindCustomerByIdService } from '@app/biller/customer';
import { BillerGetDevicesService } from '@app/biller/device';
import { BillerGetServicesService } from '@app/biller/service';
import { BillerGetTransitsService } from '@app/biller/transit';
import { DRIZZLE_CONNECTION, HandlerMeta } from '@aurorajs.dev/core-back';
import { BILLING_CUSTOMER_QUEUE, BILLING_INVOICE_QUEUE } from '@config/bullmq';
import { InjectQueue, OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Job, Queue } from 'bullmq';

import { BillerSimulatedFailureError } from './biller-simulated-failure.error';
import { BillerWorkerFailureRecorderService } from './biller-worker-failure-recorder.service';

export interface BillerCustomerJobPayload {
  runId: string;
  customerId: string;
}

interface BillerBillingRunTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

/**
 * The `customer` worker (design D2/D4/D15, tasks 7.5/7.6) — one job per customer. Gathers this
 * customer's data for the period, calls the calculator seam, and — when there is something to
 * bill — composes the invoice and stamps `billedAt` on the consumed charges inside ONE
 * transaction (D2): a throw rolls all of it back and fails only this customer's job, never the
 * rest of the run.
 *
 * A customer with `isBillingFailureSimulated` throws `BillerSimulatedFailureError` BEFORE any
 * gathering happens, so BullMQ's normal retry/backoff applies and this customer alone
 * dead-letters once retries are exhausted (spec: "The simulated failure switch dead-letters its
 * customer").
 */
@Injectable()
@Processor(BILLING_CUSTOMER_QUEUE)
export class BillerCustomerWorker extends WorkerHost {
  private readonly logger = new Logger(BillerCustomerWorker.name);

  constructor(
    private readonly findRunByIdService: BillerFindBillingRunByIdService,
    private readonly findCustomerByIdService: BillerFindCustomerByIdService,
    private readonly getDevicesService: BillerGetDevicesService,
    private readonly getTransitsService: BillerGetTransitsService,
    private readonly getServicesService: BillerGetServicesService,
    private readonly getChargesService: BillerGetChargesService,
    private readonly updateChargesService: BillerUpdateChargesService,
    private readonly calculatorService: BillerCalculateInvoiceService,
    private readonly invoiceComposer: BillerBillingInvoiceComposerService,
    private readonly progressService: BillerBillingRunStageProgressService,
    private readonly rollupService: BillerBillingRunRollupService,
    private readonly incrementRunService: BillerUpdateAndIncrementBillingRunsService,
    private readonly getErrorsService: BillerGetBillingRunErrorsService,
    private readonly updateErrorsService: BillerUpdateBillingRunErrorsService,
    private readonly failureRecorder: BillerWorkerFailureRecorderService,
    private readonly remittanceSettlementService: BillerBillingRunRemittanceSettlementService,
    @Inject(DRIZZLE_CONNECTION) private readonly db: BillerBillingRunTransactionalConnection,
    @InjectQueue(BILLING_INVOICE_QUEUE) private readonly invoiceQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<BillerCustomerJobPayload>): Promise<void> {
    await this.dispatch(job.data);
  }

  async dispatch(payload: BillerCustomerJobPayload): Promise<void> {
    const { runId, customerId } = payload;

    const run = await this.findRunByIdService.main(runId);
    const customer = await this.findCustomerByIdService.main(customerId);

    if (customer.isBillingFailureSimulated) {
      throw new BillerSimulatedFailureError(customerId);
    }

    // F5: a customer with a prior unresolved error had its INVOICE-stage slot ALREADY resolved
    // (closed) at dead-letter time — see onWorkerFailed below. If THIS attempt goes on to produce
    // a real invoice, that slot must be REOPENED (growStageTotal) before enqueuing the invoice
    // job; a fresh (never-failed) customer's slot is still the one the cycle worker reserved
    // upfront, so no growth is needed for it.
    const unresolvedErrors = await this.findUnresolvedErrors(runId, customerId);
    const isRetryOfPriorFailure = unresolvedErrors.length > 0;

    const { periodStart, periodEnd, periodStartInstant, periodEndInstant } =
      billerDerivePeriodBounds(run.period);

    const devices = await this.getDevicesService.main({
      where: { customerId: { eq: customerId } },
      relations: { tariff: true },
    });
    const transits = await this.getTransitsService.main({
      where: {
        and: [
          { customerId: { eq: customerId } },
          { occurredAt: { between: [periodStartInstant, periodEndInstant] } },
        ],
      },
    });
    const services = await this.getServicesService.main({
      where: {
        and: [
          { customerId: { eq: customerId } },
          { occurredAt: { between: [periodStartInstant, periodEndInstant] } },
        ],
      },
    });
    const charges = await this.getChargesService.main({
      where: {
        and: [
          { customerId: { eq: customerId } },
          { chargedAt: { between: [periodStartInstant, periodEndInstant] } },
          { billedAt: { isNull: true } },
        ],
      },
    });

    const input: BillerBillingInput = {
      period: run.period,
      periodStart,
      periodEnd,
      parameters: run.parameters,
      customer: {
        id: customer.id,
        code: customer.code,
        taxId: customer.taxId,
        status: customer.status,
        deregisteredAt: customer.deregisteredAt,
      },
      devices: devices.map((device: (typeof devices)[number]) => ({
        id: device.id,
        code: device.code,
        feeMode: device.feeMode,
        deliveredAt: device.deliveredAt,
        deregisteredAt: device.deregisteredAt ?? null,
        tariff: {
          id: device.tariff.id,
          code: device.tariff.code,
          feeAmount: String(device.tariff.feeAmount),
          validFrom: device.tariff.validFrom,
          validTo: device.tariff.validTo ?? null,
        },
      })),
      transits: transits.map((transit: (typeof transits)[number]) => ({
        id: transit.id,
        deviceId: transit.deviceId,
        eventType: transit.eventType,
        businessLine: transit.businessLine,
        occurredAt: transit.occurredAt,
        netAmount: String(transit.netAmount),
        taxRate: String(transit.taxRate),
        grossAmount: String(transit.grossAmount),
      })),
      services: services.map((service: (typeof services)[number]) => ({
        id: service.id,
        serviceType: service.serviceType,
        occurredAt: service.occurredAt,
        amount: String(service.amount),
        discountAmount:
          service.discountAmount === undefined || service.discountAmount === null
            ? null
            : String(service.discountAmount),
      })),
      charges: charges.map((charge: (typeof charges)[number]) => ({
        id: charge.id,
        deviceId: charge.deviceId ?? null,
        concept: charge.concept,
        amount: String(charge.amount),
        chargedAt: charge.chargedAt,
      })),
    };

    const draft = this.calculatorService.main(input);

    let invoiceId: string | undefined;

    if (draft !== null) {
      await this.db.transaction(async (tx) => {
        const txMeta: HandlerMeta = { repositoryOptions: { transaction: tx } };

        const composed = await this.invoiceComposer.compose(
          {
            runId,
            customerId,
            period: run.period,
            periodStart,
            periodEnd,
            issuedAt: new Date().toISOString().slice(0, 10),
            dueDate: new Date(Date.now() + run.parameters.dueDays * 86400000)
              .toISOString()
              .slice(0, 10),
            invoiceNumberFormat: run.parameters.invoiceNumberFormat,
            draft,
          },
          txMeta,
        );

        invoiceId = composed.created ? composed.invoiceId : undefined;

        if (charges.length > 0) {
          await this.updateChargesService.main(
            { billedAt: new Date().toISOString() },
            { where: { id: { in: charges.map((charge: { id: string }) => charge.id) } } },
            undefined,
            txMeta,
          );
        }
      });
    }

    // Work and reservations FIRST, accounting LAST. BullMQ retries a job that throws, so a
    // statement placed before the stage decrement is re-run harmlessly, while the decrement is
    // spent once per attempt — and this worker's tail reaches Redis, which is precisely what
    // fails intermittently. Growing the INVOICE total before enqueuing keeps the denominator
    // ahead of the job (see the ordering assertion in this worker's spec).
    if (invoiceId !== undefined) {
      if (isRetryOfPriorFailure) {
        // This customer's INVOICE slot was already resolved (closed) at its earlier dead-letter
        // — reopen it BEFORE enqueuing so the stage's jobsPending reflects this new invoice job.
        await this.progressService.growStageTotal(runId, BillerBillingRunStageStageEnum.INVOICE, 1);
      }
      await this.invoiceQueue.add('invoice', { runId, invoiceId });
    }

    await this.progressService.completeJob(runId, BillerBillingRunStageStageEnum.CUSTOMER);

    await this.incrementRunService.main({ customersOk: 1 }, { where: { id: { eq: runId } } });

    if (invoiceId !== undefined) {
      await this.incrementRunService.main({ invoicesCreated: 1 }, { where: { id: { eq: runId } } });
    } else if (!isRetryOfPriorFailure) {
      // A FRESH customer with nothing to bill resolves its own reserved INVOICE slot directly —
      // no invoice job will ever be enqueued for it (design F5's reserved-slot accounting).
      const { closed } = await this.progressService.completeJob(
        runId,
        BillerBillingRunStageStageEnum.INVOICE,
      );
      if (closed) {
        await this.remittanceSettlementService.settle(runId);
      }
    }
    // else: a RETRIED customer that (again) has nothing to bill — its slot was already resolved
    // when it originally dead-lettered; nothing further to do here.

    await this.resolvePriorErrors(runId, unresolvedErrors);
    await this.rollupService.finalizeIfFullyClosed(runId);
  }

  private async resolvePriorErrors(
    runId: string,
    unresolved: Array<{ id: string }>,
  ): Promise<void> {
    for (const error of unresolved) {
      await this.updateErrorsService.main(
        { isResolved: true, retriedAt: new Date().toISOString() },
        { where: { id: { eq: error.id } } },
      );
    }

    if (unresolved.length > 0) {
      await this.rollupService.closeRunIfNoUnresolvedErrors(runId);
    }
  }

  @OnWorkerEvent('failed')
  async onWorkerFailed(
    job: Job<BillerCustomerJobPayload> | undefined,
    error: Error,
  ): Promise<void> {
    if (!job?.data?.runId) {
      this.logger.error(
        `[BillerCustomerWorker] onWorkerFailed: job has no runId. error=${error.message}`,
      );
      return;
    }

    const { runId, customerId } = job.data;
    const attemptsMade = job.attemptsMade;
    const maxAttempts = job.opts?.attempts ?? 1;
    const isDeadLetter = attemptsMade >= maxAttempts;

    // Read BEFORE handleFailure writes this attempt's error row: the reserved INVOICE slot is
    // resolved on a customer's FIRST dead-letter only, and once handleFailure has run there is
    // always an unresolved error to find, so the distinction would be lost.
    const hadUnresolvedError = isDeadLetter
      ? (await this.findUnresolvedErrors(runId, customerId)).length > 0
      : false;

    await this.failureRecorder.handleFailure({
      runId,
      stage: BillerBillingRunStageStageEnum.CUSTOMER,
      jobId: job.id ?? 'unknown',
      attemptsMade,
      maxAttempts,
      error,
      customerId,
    });

    if (!isDeadLetter) {
      return;
    }

    if (!hadUnresolvedError) {
      // This customer will never produce an invoice, so the INVOICE slot the cycle worker
      // reserved for it must be resolved here. Without it the stage's jobsPending stays one
      // short for ever: the run could never close and its remittance could never settle.
      // A SECOND dead-letter of the same customer must not resolve it again — the slot was
      // already resolved the first time, and decrementing twice corrupts the counter.
      const { closed } = await this.progressService.completeJob(
        runId,
        BillerBillingRunStageStageEnum.INVOICE,
      );
      if (closed) {
        await this.remittanceSettlementService.settle(runId);
      }
    }

    await this.incrementRunService.main({ customersFailed: 1 }, { where: { id: { eq: runId } } });
    await this.rollupService.finalizeIfFullyClosed(runId);
  }

  private async findUnresolvedErrors(runId: string, customerId: string) {
    return this.getErrorsService.main({
      where: {
        and: [
          { billingRunId: { eq: runId } },
          { customerId: { eq: customerId } },
          { isResolved: { eq: false } },
        ],
      },
    });
  }
}
