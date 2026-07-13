import { GapFinderFindCompanyByIdHandler } from '@app/gap-finder/company';
import { SourceDownError } from '@app/gap-finder/sources/domain';
import { GAP_FINDER_PROFILE_PROVIDER } from '@app/gap-finder/sources/infrastructure/ports';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { RecordDiscardHandler } from './discard/record-discard.handler';
import { RecordEnterHandler } from './enter/record-enter.handler';
import { RecordDecisionHandler } from './record-decision.handler';
import { RecordWaitHandler } from './wait/record-wait.handler';

describe('RecordDecisionHandler', () => {
  let handler: RecordDecisionHandler;

  const profileProvider = { getProfile: jest.fn() };
  const findCompanyByIdHandler = { main: jest.fn() };
  const discardHandler = { main: jest.fn() };
  const waitHandler = { main: jest.fn() };
  const enterHandler = { main: jest.fn() };
  const db = { transaction: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        RecordDecisionHandler,
        { provide: GAP_FINDER_PROFILE_PROVIDER, useValue: profileProvider },
        { provide: GapFinderFindCompanyByIdHandler, useValue: findCompanyByIdHandler },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: RecordDiscardHandler, useValue: discardHandler },
        { provide: RecordWaitHandler, useValue: waitHandler },
        { provide: RecordEnterHandler, useValue: enterHandler },
      ],
    }).compile();

    handler = moduleRef.get(RecordDecisionHandler);

    findCompanyByIdHandler.main.mockResolvedValue({ id: 'company-1', ticker: 'AAPL' });
    profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' }, price: 123.45 });
    db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({}),
    );
    discardHandler.main.mockResolvedValue({ decisionId: 'decision-1', outcome: 'DISCARD' });
    waitHandler.main.mockResolvedValue({
      decisionId: 'decision-1',
      outcome: 'WAIT',
      watchlistItemId: 'wl-1',
    });
    enterHandler.main.mockResolvedValue({
      decisionId: 'decision-1',
      outcome: 'ENTER',
      positionId: 'position-1',
      positionEventId: 'event-1',
    });
  });

  const baseInput = {
    studyId: 'study-1',
    companyId: 'company-1',
    comment: 'Not for me',
  };

  describe('dispatch by outcome', () => {
    it('DISCARD dispatches to RecordDiscardHandler', async () => {
      const result = await handler.main({
        ...baseInput,
        outcome: 'DISCARD',
        discardCategory: 'VALUATION',
      });

      expect(discardHandler.main).toHaveBeenCalledTimes(1);
      expect(waitHandler.main).not.toHaveBeenCalled();
      expect(enterHandler.main).not.toHaveBeenCalled();
      expect(result).toEqual({ decisionId: 'decision-1', outcome: 'DISCARD' });
    });

    it('WAIT dispatches to RecordWaitHandler', async () => {
      await handler.main({
        ...baseInput,
        outcome: 'WAIT',
        waitKind: 'TIMING',
      });

      expect(waitHandler.main).toHaveBeenCalledTimes(1);
      expect(discardHandler.main).not.toHaveBeenCalled();
      expect(enterHandler.main).not.toHaveBeenCalled();
    });

    it('ENTER dispatches to RecordEnterHandler', async () => {
      await handler.main({ ...baseInput, outcome: 'ENTER', entryPrice: 40, quantity: 100 });

      expect(enterHandler.main).toHaveBeenCalledTimes(1);
      expect(discardHandler.main).not.toHaveBeenCalled();
      expect(waitHandler.main).not.toHaveBeenCalled();
    });

    it('an unknown outcome throws a typed error and persists nothing', async () => {
      await expect(handler.main({ ...baseInput, outcome: 'MAYBE' } as never)).rejects.toThrow(
        BadRequestException,
      );

      expect(db.transaction).not.toHaveBeenCalled();
      expect(discardHandler.main).not.toHaveBeenCalled();
    });
  });

  describe('per-outcome invariant pre-validation', () => {
    it('DISCARD without discardCategory is rejected before the transaction opens', async () => {
      await expect(handler.main({ ...baseInput, outcome: 'DISCARD' } as never)).rejects.toThrow(
        BadRequestException,
      );

      expect(db.transaction).not.toHaveBeenCalled();
    });

    it('WAIT without waitKind is rejected', async () => {
      await expect(handler.main({ ...baseInput, outcome: 'WAIT' } as never)).rejects.toThrow(
        BadRequestException,
      );
      expect(db.transaction).not.toHaveBeenCalled();
    });

    it('WAIT/VALUATION with low >= high is rejected', async () => {
      await expect(
        handler.main({
          ...baseInput,
          outcome: 'WAIT',
          waitKind: 'VALUATION',
          interestPriceLow: 70,
          interestPriceHigh: 60,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(db.transaction).not.toHaveBeenCalled();
    });

    it('WAIT/VALUATION with a valid range (low < high) proceeds', async () => {
      await handler.main({
        ...baseInput,
        outcome: 'WAIT',
        waitKind: 'VALUATION',
        interestPriceLow: 60,
        interestPriceHigh: 70,
      });

      expect(waitHandler.main).toHaveBeenCalledTimes(1);
    });

    it('ENTER with entryPrice <= 0 is rejected', async () => {
      await expect(
        handler.main({ ...baseInput, outcome: 'ENTER', entryPrice: 0, quantity: 100 }),
      ).rejects.toThrow(BadRequestException);
      expect(db.transaction).not.toHaveBeenCalled();
    });

    it('ENTER with quantity <= 0 is rejected', async () => {
      await expect(
        handler.main({ ...baseInput, outcome: 'ENTER', entryPrice: 40, quantity: 0 }),
      ).rejects.toThrow(BadRequestException);
      expect(db.transaction).not.toHaveBeenCalled();
    });
  });

  describe('priceAtDecision resolution (design D5)', () => {
    it('resolves priceAtDecision from the ProfileProvider BEFORE opening the transaction', async () => {
      const callOrder: string[] = [];
      profileProvider.getProfile.mockImplementation(() => {
        callOrder.push('profile');
        return Promise.resolve({ assetId: { ticker: 'AAPL' }, price: 55 });
      });
      db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
        callOrder.push('transaction');
        return callback({});
      });

      await handler.main({ ...baseInput, outcome: 'DISCARD', discardCategory: 'VALUATION' });

      expect(callOrder).toEqual(['profile', 'transaction']);
    });

    it('a source-down error while resolving priceAtDecision maps to 503 and persists nothing', async () => {
      profileProvider.getProfile.mockRejectedValue(new SourceDownError('fmp'));

      await expect(
        handler.main({ ...baseInput, outcome: 'DISCARD', discardCategory: 'VALUATION' }),
      ).rejects.toThrow(ServiceUnavailableException);

      expect(db.transaction).not.toHaveBeenCalled();
      expect(discardHandler.main).not.toHaveBeenCalled();
    });

    it('no price on the profile (undefined) maps to 503 and persists nothing', async () => {
      profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' } });

      await expect(
        handler.main({ ...baseInput, outcome: 'DISCARD', discardCategory: 'VALUATION' }),
      ).rejects.toThrow(ServiceUnavailableException);

      expect(db.transaction).not.toHaveBeenCalled();
    });

    // F1 (judgment-day fix) — the FieldSchema decimal handler validates the digit count of
    // `toString()` WITHOUT rounding (project gotcha), so an unrounded live price with more than 4
    // decimals must be rounded to the `decimal[12,4]` scale BEFORE it reaches
    // `decision.priceAtDecision`, or the create handler's `@ApplySchema` throws "exceeds scale".
    it('rounds an unrounded live price to 4 decimals before it reaches priceAtDecision', async () => {
      profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' }, price: 123.456789 });

      await handler.main({ ...baseInput, outcome: 'DISCARD', discardCategory: 'VALUATION' });

      expect(discardHandler.main).toHaveBeenCalledWith(
        expect.anything(),
        123.4568,
        expect.anything(),
      );
    });
  });
});
