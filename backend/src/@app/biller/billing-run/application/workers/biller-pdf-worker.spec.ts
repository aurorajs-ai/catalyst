/**
 * Direct-instantiation worker test — see biller-sync-worker.spec.ts header comment for why.
 */
import { BillerPdfWorker } from './biller-pdf-worker';

describe('BillerPdfWorker', () => {
  const progressService = { completeJob: jest.fn() };
  const rollupService = { finalizeIfFullyClosed: jest.fn() };
  const failureRecorder = { handleFailure: jest.fn() };

  function buildWorker(): BillerPdfWorker {
    return new BillerPdfWorker(progressService as never, rollupService as never, failureRecorder as never);
  }

  beforeEach(() => {
    jest.resetAllMocks();
    progressService.completeJob.mockResolvedValue({ jobsPending: 0, closed: true });
  });

  it('is a deliberate no-op that only closes its own PDF stage job', async () => {
    // Mutation this catches: the pdf worker doing ANY persistence or queue work — design D15
    // states this stage produces nothing in this change; rendering lands in a later change.
    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(progressService.completeJob).toHaveBeenCalledWith('run-1', 'PDF');
  });

  it('asks the rollup service to finalize the run after closing its job', async () => {
    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(rollupService.finalizeIfFullyClosed).toHaveBeenCalledWith('run-1');
  });
});
