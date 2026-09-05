import { Test } from '@nestjs/testing';

import { BillerBillingRunStageStageEnum } from '@api/graphql';
import { BillerCreateBillingRunErrorService } from '@app/biller/billing-run-error';
import { BillerBillingRunStageProgressService } from '@app/biller/billing-run/shared';

import { BillerWorkerFailureRecorderService } from './biller-worker-failure-recorder.service';

describe('BillerWorkerFailureRecorderService', () => {
  const createErrorService = { main: jest.fn() };
  const progressService = { failJob: jest.fn() };

  let service: BillerWorkerFailureRecorderService;

  beforeEach(async () => {
    jest.clearAllMocks();
    progressService.failJob.mockResolvedValue({ jobsPending: 2, closed: false });
    const moduleRef = await Test.createTestingModule({
      providers: [
        BillerWorkerFailureRecorderService,
        { provide: BillerCreateBillingRunErrorService, useValue: createErrorService },
        { provide: BillerBillingRunStageProgressService, useValue: progressService },
      ],
    }).compile();

    service = moduleRef.get(BillerWorkerFailureRecorderService);
  });

  it('records nothing for an attempt that still has retries remaining', async () => {
    // Mutation this catches: recording an error row (or incrementing jobsFailed) on every
    // failure instead of only the exhausted one — that would count a job as dead-lettered while
    // BullMQ is still going to retry it, per the spec's "an intermediate attempt is not an error
    // record" scenario.
    await service.handleFailure({
      runId: 'run-1',
      stage: BillerBillingRunStageStageEnum.CUSTOMER,
      jobId: 'job-1',
      attemptsMade: 2,
      maxAttempts: 5,
      error: new Error('transient'),
      customerId: 'customer-1',
    });

    expect(createErrorService.main).not.toHaveBeenCalled();
    expect(progressService.failJob).not.toHaveBeenCalled();
  });

  it('writes one error row and increments the stage failed count once retries are exhausted', async () => {
    // Mutation this catches: using `>` instead of `>=` (an exactly-exhausted attempt would never
    // dead-letter), or omitting any of the required error-row fields (jobId/attempts/error).
    await service.handleFailure({
      runId: 'run-1',
      stage: BillerBillingRunStageStageEnum.CUSTOMER,
      jobId: 'job-1',
      attemptsMade: 5,
      maxAttempts: 5,
      error: new Error('boom'),
      customerId: 'customer-1',
    });

    expect(createErrorService.main).toHaveBeenCalledTimes(1);
    expect(createErrorService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        billingRunId: 'run-1',
        stage: 'CUSTOMER',
        customerId: 'customer-1',
        jobId: 'job-1',
        attempts: 5,
        error: 'boom',
        isResolved: false,
        retriedAt: null,
      }),
    );
    expect(progressService.failJob).toHaveBeenCalledTimes(1);
    expect(progressService.failJob).toHaveBeenCalledWith('run-1', BillerBillingRunStageStageEnum.CUSTOMER);
  });

  it('reports whether the dead-letter own decrement drained the stage', async () => {
    // Mutation this catches: returning void, or hardcoding closed. A dead-letter drains a stage
    // exactly like a success does, and the caller owes the stage's closure work — for the INVOICE
    // stage, settling the run's remittance (design F5). Discarding failJob's result is how a run
    // whose last invoice job dead-letters ends up with no remittance at all.
    progressService.failJob.mockResolvedValue({ jobsPending: 0, closed: true });

    const result = await service.handleFailure({
      runId: 'run-1',
      stage: BillerBillingRunStageStageEnum.INVOICE,
      jobId: 'job-3',
      attemptsMade: 3,
      maxAttempts: 3,
      error: new Error('boom'),
    });

    expect(result).toEqual({ deadLettered: true, closed: true });
  });

  it('reports no dead-letter while attempts remain, so the caller does nothing', async () => {
    const result = await service.handleFailure({
      runId: 'run-1',
      stage: BillerBillingRunStageStageEnum.INVOICE,
      jobId: 'job-4',
      attemptsMade: 1,
      maxAttempts: 3,
      error: new Error('boom'),
    });

    expect(result).toEqual({ deadLettered: false, closed: false });
    expect(progressService.failJob).not.toHaveBeenCalled();
  });

  it('defaults customerId to null for non-customer stages (sync, cycle, pdf, remittance jobs)', async () => {
    // Mutation this catches: forwarding `undefined` instead of `null` — the field is nullable,
    // and undefined would be dropped from the payload rather than persisted as "no customer".
    await service.handleFailure({
      runId: 'run-1',
      stage: BillerBillingRunStageStageEnum.SYNC,
      jobId: 'job-2',
      attemptsMade: 3,
      maxAttempts: 3,
      error: new Error('sync failed'),
    });

    expect(createErrorService.main).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: null }),
    );
  });
});
