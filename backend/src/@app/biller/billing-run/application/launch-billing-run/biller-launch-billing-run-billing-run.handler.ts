/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun, BillerBillingRunStateEnum } from '@api/graphql';
import { BillerFindBillingCycleByIdService } from '@app/biller/billing-cycle';
import { BillerCreateBillingRunService } from '@app/biller/billing-run/application/create/biller-create-billing-run.service';
import { BillerFindBillingRunByIdService } from '@app/biller/billing-run/application/find/biller-find-billing-run-by-id.service';
import { BillerGetBillingRunsService } from '@app/biller/billing-run/application/get/biller-get-billing-runs.service';
import { BillerBillingParameterReaderService } from '@app/biller/billing-run/shared';
import { DRIZZLE_CONNECTION, HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { BILLING_SYNC_QUEUE } from '@config/bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Queue } from 'bullmq';

import { BillerLaunchBillingRunPayload } from './biller-launch-billing-run.types';

interface BillerBillingRunTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

/** A reserving run in one of these states reads as "already billed" rather than "in progress"
 * (design D4). `FAILED` and `CANCELLED` never appear here: both empty their own `reservedPeriod`
 * on the way in, so the lookup below never matches them for this pair. */
const ALREADY_BILLED_STATES = [
  BillerBillingRunStateEnum.COMPLETED,
  BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS,
];

/**
 * Launches the billing of a period and cycle pair (design D1/D4, tasks 5.1/5.2). Validates the
 * runtime parameters (a missing key fails the launch loudly), resolves the pair through the run
 * that currently holds it — the one whose own `reservedPeriod`/`billingCycleId` columns match,
 * never through a separate registry — and refuses with ONE of two distinct messages read from
 * that run's state (D4). For a free pair, creates the run and writes its `reservedPeriod` in ONE
 * transaction, before enqueuing the `sync` job.
 */
@Injectable()
export class BillerLaunchBillingRunBillingRunHandler {
  constructor(
    private readonly parameterReader: BillerBillingParameterReaderService,
    private readonly getBillingRunsService: BillerGetBillingRunsService,
    private readonly createRunService: BillerCreateBillingRunService,
    private readonly findRunByIdService: BillerFindBillingRunByIdService,
    private readonly findBillingCycleByIdService: BillerFindBillingCycleByIdService,
    @Inject(DRIZZLE_CONNECTION) private readonly db: BillerBillingRunTransactionalConnection,
    @InjectQueue(BILLING_SYNC_QUEUE) private readonly syncQueue: Queue,
  ) {}

  async main(
    payload: BillerLaunchBillingRunPayload,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRun> {
    let parameters;
    try {
      parameters = await this.parameterReader.main();
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }

    // Validated BEFORE the reservation lookup: an unknown or inactive cycle would otherwise create
    // a run that selects zero customers (the CYCLE stage filters by this same reference), bills
    // nothing, and still holds the period-and-cycle pair as taken — blocking it behind an empty run.
    const billingCycle = await this.findBillingCycleByIdService.main(payload.cycle);

    if (!billingCycle) {
      throw new NotFoundException(`Billing cycle "${payload.cycle}" does not exist.`);
    }

    if (!billingCycle.isActive) {
      throw new BadRequestException(`Billing cycle "${payload.cycle}" is not active.`);
    }

    const reservingRuns = await this.getBillingRunsService.main({
      where: {
        and: [{ billingCycleId: { eq: payload.cycle } }, { reservedPeriod: { eq: payload.period } }],
      },
    });
    const reservingRun = reservingRuns[0];

    if (reservingRun !== undefined) {
      if (ALREADY_BILLED_STATES.includes(reservingRun.state)) {
        throw new ConflictException(
          `Period "${payload.period}" and cycle "${payload.cycle}" are already billed; delete the billing run before relaunching.`,
        );
      }
      throw new ConflictException(
        `A billing run ("${reservingRun.id}") is already in progress for period "${payload.period}" and cycle "${payload.cycle}".`,
      );
    }

    const runId = uuid();

    await this.db.transaction(async (tx) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };

      await this.createRunService.main(
        {
          id: runId,
          period: payload.period,
          billingCycleId: payload.cycle,
          reservedPeriod: payload.period,
          state: BillerBillingRunStateEnum.CREATED,
          launchedByAccountId: payload.launchedByAccountId,
          customersTotal: 0,
          customersOk: 0,
          customersFailed: 0,
          invoicesCreated: 0,
          parameters,
          startedAt: new Date().toISOString(),
        },
        txMeta,
      );
    });

    await this.syncQueue.add('sync', { runId });

    return this.findRunByIdService.main(runId, undefined, handlerMeta);
  }
}
