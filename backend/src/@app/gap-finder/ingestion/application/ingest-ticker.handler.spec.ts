import {
  SourceDownError,
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IngestTickerHandler } from './ingest-ticker.handler';
import { IngestionService } from './ingestion.service';

describe('IngestTickerHandler', () => {
  let handler: IngestTickerHandler;
  const ingestionService = { ingestTicker: jest.fn() };

  const summary = {
    target: {
      ticker: 'AAPL',
      status: 'ingested',
      ingestedYears: 10,
      estimateRows: 2,
      quarantinedRows: 0,
    },
    peers: [],
    totals: { ingested: 1, cached: 0, quarantined: 0, degraded: 0 },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [IngestTickerHandler, { provide: IngestionService, useValue: ingestionService }],
    }).compile();

    handler = moduleRef.get(IngestTickerHandler);
  });

  it('delegates to the service and returns its summary verbatim', async () => {
    ingestionService.ingestTicker.mockResolvedValue(summary);
    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    const result = await handler.main({ ticker: 'aapl', force: true }, handlerMeta);

    expect(ingestionService.ingestTicker).toHaveBeenCalledWith(
      { ticker: 'aapl', force: true },
      handlerMeta,
    );
    expect(result).toBe(summary);
  });

  it('rejects an empty ticker with BadRequestException before touching the service', async () => {
    await expect(handler.main({ ticker: '   ' })).rejects.toBeInstanceOf(BadRequestException);
    expect(ingestionService.ingestTicker).not.toHaveBeenCalled();
  });

  it('rejects a non-string ticker with 400, never a 500 (F2)', async () => {
    await expect(handler.main({ ticker: 123 as unknown as string })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(ingestionService.ingestTicker).not.toHaveBeenCalled();
  });

  it('rejects a non-boolean force with 400 (F2)', async () => {
    await expect(
      handler.main({ ticker: 'AAPL', force: 'yes' as unknown as boolean }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(ingestionService.ingestTicker).not.toHaveBeenCalled();
  });

  it('rejects a non-object peerOverrides (null, array, string) with 400, never a TypeError-500 (G2)', async () => {
    // JSON clients (n8n included) can serialize an "empty" override as null — it must be a
    // clean 400, not a crash inside the guard.
    await expect(
      handler.main({ ticker: 'AAPL', peerOverrides: null as unknown as undefined }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      handler.main({ ticker: 'AAPL', peerOverrides: ['SONY'] as unknown as undefined }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      handler.main({ ticker: 'AAPL', peerOverrides: 'SONY' as unknown as undefined }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(ingestionService.ingestTicker).not.toHaveBeenCalled();
  });

  it('rejects peerOverrides whose add/remove entries are not all strings with 400, never a 500 (F2)', async () => {
    await expect(
      handler.main({
        ticker: 'AAPL',
        peerOverrides: { add: ['MSFT', 123] as unknown as string[] },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      handler.main({
        ticker: 'AAPL',
        peerOverrides: { remove: 'GOOGL' as unknown as string[] },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(ingestionService.ingestTicker).not.toHaveBeenCalled();
  });

  it('maps SourceDownError to 503 ServiceUnavailable', async () => {
    ingestionService.ingestTicker.mockRejectedValue(new SourceDownError('fmp'));

    await expect(handler.main({ ticker: 'AAPL' })).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('maps SourceRateLimitedError to 429', async () => {
    ingestionService.ingestTicker.mockRejectedValue(new SourceRateLimitedError('fmp'));

    const promise = handler.main({ ticker: 'AAPL' });
    await expect(promise).rejects.toBeInstanceOf(HttpException);
    await promise.catch((error: HttpException) => {
      expect(error.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    });
  });

  it('maps SourceNotFoundError to 404 NotFound', async () => {
    ingestionService.ingestTicker.mockRejectedValue(new SourceNotFoundError('fmp', 'NOPE'));

    await expect(handler.main({ ticker: 'NOPE' })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('lets unexpected errors propagate untouched (no blanket catch)', async () => {
    const dbError = new Error('connection refused');
    ingestionService.ingestTicker.mockRejectedValue(dbError);

    await expect(handler.main({ ticker: 'AAPL' })).rejects.toBe(dbError);
  });
});
