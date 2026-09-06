/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun, BillerBillingRunStateEnum } from '@api/graphql';
import {
  BillerCreateBillingRunService,
  BillerFindBillingRunByIdService,
} from '@app/biller/billing-run';
import { BillerCreateBillingPeriodService } from '@app/biller/billing-period/application/create/biller-create-billing-period.service';
import { BillerGetBillingPeriodsService } from '@app/biller/billing-period/application/get/biller-get-billing-periods.service';
import { BillerBillingParameterReaderService } from '@app/biller/billing-run/shared';
import { DRIZZLE_CONNECTION, HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { BILLING_SYNC_QUEUE } from '@config/bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, ConflictException, Inject, Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';

import { BillerLaunchBillingRunPayload } from './biller-launch-billing-run.types';

interface BillerBillingRunTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

/**
 * Launches the billing of a period (design D7/D12/D13, tasks 9.1/9.2). Validates the runtime
 * parameters (a missing key fails the launch loudly — D12), refuses a period already taken by the
 * period registry with ONE of two distinct messages (D7), and — for a free period — creates the
 * run and its period-registry row in ONE transaction before enqueuing the `sync` job.
 */
@Injectable()
export class BillerLaunchBillingRunBillingRunHandler {
  constructor(
    private readonly parameterReader: BillerBillingParameterReaderService,
    private readonly getBillingPeriodsService: BillerGetBillingPeriodsService,
    private readonly createRunService: BillerCreateBillingRunService,
    private readonly createBillingPeriodService: BillerCreateBillingPeriodService,
    private readonly findRunByIdService: BillerFindBillingRunByIdService,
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

    const registryRows = await this.getBillingPeriodsService.main({
      where: { period: { eq: payload.period } },
    });
    const registryRow = registryRows[0];

    if (registryRow !== undefined) {
      if (registryRow.billedAt === null) {
        throw new ConflictException(
          `A billing run is already in progress for period "${payload.period}".`,
        );
      }
      throw new ConflictException(
        `Period "${payload.period}" is already billed; delete it before relaunching.`,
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
          cycle: payload.cycle,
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

      await this.createBillingPeriodService.main(
        {
          id: uuid(),
          period: payload.period,
          currentBillingRunId: runId,
          billedAt: null,
        },
        txMeta,
      );
    });

    await this.syncQueue.add('sync', { runId });

    // An EXPLICIT empty `relations` rather than `undefined`: the run declares `launchedByAccount`,
    // which points at `iam/account` — another bounded context — and a relation that crosses one
    // cannot be expressed in the Drizzle layer, so asking for it fails the whole launch with
    // "Unknown relation launchedByAccount". The scalar `launchedByAccountId` is on the row and is
    // all any caller needs; read the account through the cross-bounded-context port if a screen
    // ever has to show it. See `docs/PRD-RELACIONES-CRUZADAS.md` (backlog AU-4) for the real fix,
    // which belongs to the generator.
    return this.findRunByIdService.main(runId, { relations: {} }, handlerMeta);
  }
}
