import { Test } from '@nestjs/testing';

import { BillerBillingRunStateEnum } from '@api/graphql';
import {
  BillerFindBillingRunByIdService,
  BillerUpdateBillingRunByIdService,
} from '@app/biller/billing-run';
import { BillerGetBillingRunErrorsService } from '@app/biller/billing-run-error';
import { BillerGetBillingRunStagesService } from '@app/biller/billing-run-stage';

import { BillerBillingRunRollupService } from './biller-billing-run-rollup.service';

function stageRow(overrides: Partial<Record<string, unknown>> = {}) {
  return { jobsTotal: 1, jobsCompleted: 1, jobsFailed: 0, jobsPending: 0, ...overrides };
}

describe('BillerBillingRunRollupService', () => {
  const getStagesService = { main: jest.fn() };
  const getErrorsService = { main: jest.fn() };
  const findRunByIdService = { main: jest.fn() };
  const updateRunService = { main: jest.fn() };

  let service: BillerBillingRunRollupService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        BillerBillingRunRollupService,
        { provide: BillerGetBillingRunStagesService, useValue: getStagesService },
        { provide: BillerGetBillingRunErrorsService, useValue: getErrorsService },
        { provide: BillerFindBillingRunByIdService, useValue: findRunByIdService },
        { provide: BillerUpdateBillingRunByIdService, useValue: updateRunService },
      ],
    }).compile();

    service = moduleRef.get(BillerBillingRunRollupService);
  });

  describe('finalizeIfFullyClosed()', () => {
    beforeEach(() => {
      findRunByIdService.main.mockResolvedValue({
        id: 'run-1',
        state: BillerBillingRunStateEnum.IN_PROGRESS,
      });
    });

    it('does nothing when the run has already reached a terminal state (F4)', async () => {
      // Mutation this catches: writing the run's state with no guard on its current state — a
      // late settlement (a retry in flight when the month is cancelled, or a stalled-job
      // redelivery) would flip a CANCELLED or FAILED run back to COMPLETED and re-mark the
      // pair as billed, exactly the resurrection the spec's "A terminal state does not move
      // again" scenario forbids.
      findRunByIdService.main.mockResolvedValue({
        id: 'run-1',
        state: BillerBillingRunStateEnum.CANCELLED,
      });
      const stages = [
        { stage: 'SYNC', ...stageRow() },
        { stage: 'CYCLE', ...stageRow() },
        { stage: 'CUSTOMER', ...stageRow() },
        { stage: 'INVOICE', ...stageRow() },
        { stage: 'PDF', ...stageRow() },
        { stage: 'REMITTANCE', ...stageRow() },
      ];
      getStagesService.main.mockResolvedValue(stages);

      await service.finalizeIfFullyClosed('run-1');

      expect(updateRunService.main).not.toHaveBeenCalled();
    });

    it('moves the run to COMPLETED when every one of the six stages has closed with zero failures', async () => {
      // Mutation this catches: requiring fewer than six stages, or ignoring jobsFailed, would
      // close a run early or misclassify a clean run as errored.
      const stages = [
        { stage: 'SYNC', ...stageRow() },
        { stage: 'CYCLE', ...stageRow() },
        { stage: 'CUSTOMER', ...stageRow() },
        { stage: 'INVOICE', ...stageRow() },
        { stage: 'PDF', ...stageRow() },
        { stage: 'REMITTANCE', ...stageRow() },
      ];
      getStagesService.main.mockResolvedValue(stages);

      await service.finalizeIfFullyClosed('run-1');

      expect(updateRunService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'run-1',
          state: BillerBillingRunStateEnum.COMPLETED,
          finishedAt: expect.any(String),
        }),
        undefined,
        undefined,
      );
    });

    it('leaves the run\'s own reservedPeriod untouched when it reaches COMPLETED — the reservation IS the "already billed" mark', async () => {
      // Mutation this catches: emptying or overwriting reservedPeriod here — the run's own
      // reservation is what makes the launch handler's "already billed" refusal reachable; there
      // is no separate registry flag to stamp any more (design D1/D4).
      const stages = [
        { stage: 'SYNC', ...stageRow() },
        { stage: 'CYCLE', ...stageRow() },
        { stage: 'CUSTOMER', ...stageRow() },
        { stage: 'INVOICE', ...stageRow() },
        { stage: 'PDF', ...stageRow() },
        { stage: 'REMITTANCE', ...stageRow() },
      ];
      getStagesService.main.mockResolvedValue(stages);

      await service.finalizeIfFullyClosed('run-1');

      expect(updateRunService.main).toHaveBeenCalledTimes(1);
      expect(updateRunService.main.mock.calls[0][0]).not.toHaveProperty('reservedPeriod');
    });

    it('moves the run to COMPLETED_WITH_ERRORS when any stage closed with at least one failure, keeping its reservation untouched too', async () => {
      // Mutation this catches: only checking the LAST stage's jobsFailed instead of every stage —
      // a customer-stage failure must still mark the run errored even though later stages (pdf,
      // remittance) closed cleanly. Also mutation-checks the same reservedPeriod-untouched
      // invariant as the clean-COMPLETED case, since a pair completed with errors is still billed.
      const stages = [
        { stage: 'SYNC', ...stageRow() },
        { stage: 'CYCLE', ...stageRow() },
        { stage: 'CUSTOMER', ...stageRow({ jobsCompleted: 6, jobsFailed: 1, jobsPending: 0 }) },
        { stage: 'INVOICE', ...stageRow() },
        { stage: 'PDF', ...stageRow() },
        { stage: 'REMITTANCE', ...stageRow() },
      ];
      getStagesService.main.mockResolvedValue(stages);

      await service.finalizeIfFullyClosed('run-1');

      expect(updateRunService.main).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'run-1', state: BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS }),
        undefined,
        undefined,
      );
      expect(updateRunService.main.mock.calls[0][0]).not.toHaveProperty('reservedPeriod');
    });

    it('does nothing while at least one stage still has jobs pending', async () => {
      // Mutation this catches: closing the run on partial stage coverage (e.g. treating "PDF
      // stage row missing" or "PDF stage still pending" as if the run were done).
      const stages = [
        { stage: 'SYNC', ...stageRow() },
        { stage: 'CYCLE', ...stageRow() },
        { stage: 'CUSTOMER', ...stageRow() },
        { stage: 'INVOICE', ...stageRow() },
        { stage: 'PDF', ...stageRow({ jobsCompleted: 0, jobsPending: 1 }) },
        { stage: 'REMITTANCE', ...stageRow({ jobsCompleted: 0, jobsPending: 1 }) },
      ];
      getStagesService.main.mockResolvedValue(stages);

      await service.finalizeIfFullyClosed('run-1');

      expect(updateRunService.main).not.toHaveBeenCalled();
    });
  });

  describe('failRun()', () => {
    it('moves the run to FAILED with the given reason and empties its own reservedPeriod, in the same write', async () => {
      // Mutation this catches: setting FAILED without emptying reservedPeriod (or vice versa) —
      // the exact defect that left a failed run's pair permanently unrelaunchable (spec:
      // "Requirement: One vigent run per period and cycle" — "A failed run releases the period").
      findRunByIdService.main.mockResolvedValue({
        id: 'run-1',
        state: BillerBillingRunStateEnum.VALIDATING,
      });

      await service.failRun('run-1', 'boom');

      expect(updateRunService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'run-1',
          state: BillerBillingRunStateEnum.FAILED,
          failureReason: 'boom',
          finishedAt: expect.any(String),
          reservedPeriod: null,
        }),
        undefined,
        undefined,
      );
    });

    it('does nothing when the run has already reached a terminal state', async () => {
      // Mutation this catches: unconditionally writing on an already-FAILED or already-CANCELLED
      // run — a terminal state must never move again (spec: "A terminal state does not move
      // again").
      findRunByIdService.main.mockResolvedValue({
        id: 'run-1',
        state: BillerBillingRunStateEnum.CANCELLED,
      });

      await service.failRun('run-1', 'boom');

      expect(updateRunService.main).not.toHaveBeenCalled();
    });
  });

  describe('closeRunIfNoUnresolvedErrors()', () => {
    it('moves a COMPLETED_WITH_ERRORS run to COMPLETED when no unresolved error remains', async () => {
      // Mutation this catches: not checking run.state first (a CREATED or already-COMPLETED run
      // must never be pushed to COMPLETED by this call) or ignoring unresolved rows entirely.
      findRunByIdService.main.mockResolvedValue({
        id: 'run-1',
        state: BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS,
      });
      getErrorsService.main.mockResolvedValue([]);

      await service.closeRunIfNoUnresolvedErrors('run-1');

      expect(updateRunService.main).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'run-1', state: BillerBillingRunStateEnum.COMPLETED }),
        undefined,
        undefined,
      );
    });

    it('does nothing when an unresolved error still remains', async () => {
      findRunByIdService.main.mockResolvedValue({
        id: 'run-1',
        state: BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS,
      });
      getErrorsService.main.mockResolvedValue([{ id: 'error-2', isResolved: false }]);

      await service.closeRunIfNoUnresolvedErrors('run-1');

      expect(updateRunService.main).not.toHaveBeenCalled();
    });

    it('does nothing when the run is not COMPLETED_WITH_ERRORS', async () => {
      findRunByIdService.main.mockResolvedValue({
        id: 'run-1',
        state: BillerBillingRunStateEnum.IN_PROGRESS,
      });

      await service.closeRunIfNoUnresolvedErrors('run-1');

      expect(getErrorsService.main).not.toHaveBeenCalled();
      expect(updateRunService.main).not.toHaveBeenCalled();
    });
  });
});
