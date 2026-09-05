import { BillerBillingRunStageStageEnum } from '@api/graphql';
import { BillerBillingInvoiceComposerService } from '@app/biller/billing-run/application/compose';
import { BillerCalculateInvoiceService } from '@app/biller/billing-run/application/calculate';
import type { BillerBillingInput } from '@app/biller/billing-run/domain';
import {
  BillerBillingRunRollupService,
  BillerBillingRunStageProgressService,
} from '@app/biller/billing-run/shared';
import { BillerUpdateAndIncrementBillingRunsService } from '@app/biller/billing-run';
import { BillerGetBillingRunErrorsService } from '@app/biller/billing-run-error/application/get/biller-get-billing-run-errors.service';
import { BillerUpdateBillingRunErrorsService } from '@app/biller/billing-run-error/application/update/biller-update-billing-run-errors.service';
import { BillerFindBillingRunByIdService } from '@app/biller/billing-run';
import { BillerUpdateChargesService } from '@app/biller/charge/application/update/biller-update-charges.service';
import { BillerGetChargesService } from '@app/biller/charge/application/get/biller-get-charges.service';
import { BillerFindCustomerByIdService } from '@app/biller/customer/application/find/biller-find-customer-by-id.service';
import { BillerGetDevicesService } from '@app/biller/device/application/get/biller-get-devices.service';
import { BillerGetServicesService } from '@app/biller/service/application/get/biller-get-services.service';
import { BillerGetTransitsService } from '@app/biller/transit/application/get/biller-get-transits.service';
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

    const periodStart = `${run.period.slice(0, 4)}-${run.period.slice(4, 6)}-01`;
    const periodEnd = new Date(Number(run.period.slice(0, 4)), Number(run.period.slice(4, 6)), 0)
      .toISOString()
      .slice(0, 10);
    const periodStartInstant = `${periodStart}T00:00:00.000Z`;
    const periodEndInstant = `${periodEnd}T23:59:59.999Z`;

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
          { chargedAt: { between: [periodStart, periodEnd] } },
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
        discountAmount: service.discountAmount === undefined || service.discountAmount === null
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

    await this.progressService.completeJob(runId, BillerBillingRunStageStageEnum.CUSTOMER);

    await this.incrementRunService.main(
      { customersOk: 1 },
      { where: { id: { eq: runId } } },
    );

    if (invoiceId !== undefined) {
      await this.incrementRunService.main(
        { invoicesCreated: 1 },
        { where: { id: { eq: runId } } },
      );
      await this.progressService.growStageTotal(runId, BillerBillingRunStageStageEnum.INVOICE, 1);
      await this.invoiceQueue.add('invoice', { runId, invoiceId });
    }

    await this.resolvePriorErrorIfAny(runId, customerId);
    await this.rollupService.finalizeIfFullyClosed(runId);
  }

  private async resolvePriorErrorIfAny(runId: string, customerId: string): Promise<void> {
    const unresolved = await this.getErrorsService.main({
      where: {
        and: [
          { billingRunId: { eq: runId } },
          { customerId: { eq: customerId } },
          { isResolved: { eq: false } },
        ],
      },
    });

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
  async onWorkerFailed(job: Job<BillerCustomerJobPayload> | undefined, error: Error): Promise<void> {
    if (!job?.data?.runId) {
      this.logger.error(`[BillerCustomerWorker] onWorkerFailed: job has no runId. error=${error.message}`);
      return;
    }

    const { runId, customerId } = job.data;
    const attemptsMade = job.attemptsMade;
    const maxAttempts = job.opts?.attempts ?? 1;

    await this.failureRecorder.handleFailure({
      runId,
      stage: BillerBillingRunStageStageEnum.CUSTOMER,
      jobId: job.id ?? 'unknown',
      attemptsMade,
      maxAttempts,
      error,
      customerId,
    });

    if (attemptsMade >= maxAttempts) {
      await this.incrementRunService.main(
        { customersFailed: 1 },
        { where: { id: { eq: runId } } },
      );
      await this.rollupService.finalizeIfFullyClosed(runId);
    }
  }
}
