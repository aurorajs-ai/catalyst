import { ConflictException } from '@nestjs/common';

import { BillerBillingRunStateEnum } from '@api/graphql';

import { BillerRetryBillingRunCustomerBillingRunHandler } from './biller-retry-billing-run-customer-billing-run.handler';

describe('BillerRetryBillingRunCustomerBillingRunHandler', () => {
  const findRunByIdService = { main: jest.fn() };
  const getErrorsService = { main: jest.fn() };
  const updateErrorsService = { main: jest.fn() };
  const incrementStageService = { main: jest.fn() };
  const customerQueue = { add: jest.fn() };

  function buildHandler(): BillerRetryBillingRunCustomerBillingRunHandler {
    return new BillerRetryBillingRunCustomerBillingRunHandler(
      findRunByIdService as never,
      getErrorsService as never,
      updateErrorsService as never,
      incrementStageService as never,
      customerQueue as never,
    );
  }

  beforeEach(() => {
    jest.resetAllMocks();
    findRunByIdService.main.mockResolvedValue({
      id: 'run-1',
      state: BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS,
    });
    getErrorsService.main.mockResolvedValue([{ id: 'error-1', isResolved: false }]);
  });

  it('enqueues exactly one customer job carrying the SAME run id', async () => {
    // Mutation this catches: enqueuing more than one job, or enqueuing with a NEW run id — the
    // spec requires the retry to stay inside the existing run's history.
    await buildHandler().main({ runId: 'run-1', customerId: 'customer-1' });

    expect(customerQueue.add).toHaveBeenCalledTimes(1);
    expect(customerQueue.add).toHaveBeenCalledWith('customer', { runId: 'run-1', customerId: 'customer-1' });
  });

  it('marks the error retried and adjusts the customer stage counters (undoes the earlier failure tally)', async () => {
    // Mutation this catches: leaving jobsFailed/jobsPending untouched — the stage would keep
    // reporting the customer as failed even while a fresh attempt is in flight.
    await buildHandler().main({ runId: 'run-1', customerId: 'customer-1' });

    expect(updateErrorsService.main).toHaveBeenCalledWith(
      { retriedAt: expect.any(String) },
      { where: { id: { eq: 'error-1' } } },
    );
    expect(incrementStageService.main).toHaveBeenCalledWith(
      { jobsFailed: -1, jobsPending: 1 },
      { where: { billingRunId: { eq: 'run-1' }, stage: { eq: 'CUSTOMER' } } },
      undefined,
      undefined,
    );
  });

  it('refuses a run that is not COMPLETED_WITH_ERRORS, and enqueues nothing', async () => {
    findRunByIdService.main.mockResolvedValue({ id: 'run-1', state: BillerBillingRunStateEnum.IN_PROGRESS });

    await expect(
      buildHandler().main({ runId: 'run-1', customerId: 'customer-1' }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(customerQueue.add).not.toHaveBeenCalled();
    expect(updateErrorsService.main).not.toHaveBeenCalled();
  });
});
