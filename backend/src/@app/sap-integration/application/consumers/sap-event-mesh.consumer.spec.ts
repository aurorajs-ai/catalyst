/**
 * Unit tests for SapEventMeshConsumer.
 *
 * Tests the ack-after-success and no-ack-on-ingest-failure contracts (F5),
 * and the consume() signature with connectionId (F6).
 * consume() is tested directly to avoid mocking the full HTTP poll path.
 *
 * connectionId sourcing (D3): the consumer no longer resolves a DB SapConnection.
 * When pull() is called without a connectionId, it reads SAP_CONNECTION_ID from
 * ConfigService (a non-secret logical label) or falls back to null.
 */
import { AUDITING_HTTP_MONITOR } from '@bridges/auditing/http-communication/index.js';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { of, throwError } from 'rxjs';
import type { Mock } from 'vitest';
import { SapEventMeshConsumer } from './sap-event-mesh.consumer.js';
import { SapIngestHandler } from './sap-ingest-handler.js';

const MESH_URL = 'https://sap-event-mesh.example.com';
const QUEUE_NAME = 'my-queue';
const MESSAGE_ID = 'msg-abc-123';
const TOKEN = 'test-bearer-token';
const CONNECTION_LABEL = 'PRD-S4';

const buildConfigService = (connectionId?: string) => ({
  get: (key: string) => {
    const map: Record<string, string | undefined> = {
      SAP_EVENT_MESH_URL: MESH_URL,
      SAP_EVENT_MESH_QUEUE: QUEUE_NAME,
      SAP_EVENT_MESH_TOKEN: TOKEN,
      SAP_CONNECTION_ID: connectionId,
    };
    return map[key];
  },
});

describe('SapEventMeshConsumer', () => {
  let consumer: SapEventMeshConsumer;
  let httpService: { get: Mock; post: Mock };
  let monitor: { createHttpService: Mock };
  let ingestHandler: { ingest: Mock };

  beforeEach(async () => {
    vi.clearAllMocks();

    httpService = { get: vi.fn(), post: vi.fn() };

    monitor = { createHttpService: vi.fn(() => httpService) };
    ingestHandler = { ingest: vi.fn().mockResolvedValue(undefined) };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        SapEventMeshConsumer,
        { provide: AUDITING_HTTP_MONITOR, useValue: monitor },
        { provide: ConfigService, useValue: buildConfigService(CONNECTION_LABEL) },
        { provide: SapIngestHandler, useValue: ingestHandler },
      ],
    }).compile();

    consumer = moduleRef.get(SapEventMeshConsumer);
  });

  it('creates its HTTP client through the monitor with its declaration', () => {
    expect(monitor.createHttpService).toHaveBeenCalledWith({
      system: 'sap',
      level: 'PAYLOAD',
      maskedBodyFields: ['access_token'],
    });
  });

  // -------------------------------------------------------------------------
  // F5-a: ack POSTed after successful ingest
  // -------------------------------------------------------------------------

  it('(F5-a) POSTs acknowledgement after ingest() succeeds', async () => {
    httpService.post.mockReturnValue(of({ status: 200, data: {} }));

    await consumer.consume({ body: { specversion: '1.0' }, messageId: MESSAGE_ID });

    expect(ingestHandler.ingest).toHaveBeenCalledTimes(1);
    expect(httpService.post).toHaveBeenCalledTimes(1);
    const [ackUrl] = httpService.post.mock.calls[0];
    expect(ackUrl).toContain(
      `/queues/${encodeURIComponent(QUEUE_NAME)}/messages/${encodeURIComponent(MESSAGE_ID)}/acknowledgement`,
    );
  });

  // -------------------------------------------------------------------------
  // F5-b: ack NOT sent when ingest() throws
  // -------------------------------------------------------------------------

  it('(F5-b) does NOT POST acknowledgement when ingest() throws', async () => {
    ingestHandler.ingest.mockRejectedValue(new Error('DB connection lost'));

    await expect(
      consumer.consume({ body: { specversion: '1.0' }, messageId: MESSAGE_ID }),
    ).rejects.toThrow('DB connection lost');

    expect(httpService.post).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // F5-c: missing messageId — ingest proceeds but ack is skipped
  // -------------------------------------------------------------------------

  it('(F5-c) does not POST ack when messageId is absent', async () => {
    await consumer.consume({ body: { specversion: '1.0' }, messageId: undefined });

    expect(ingestHandler.ingest).toHaveBeenCalledTimes(1);
    expect(httpService.post).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // F5-d: ack POST failure is swallowed (idempotency handles redeliver)
  // -------------------------------------------------------------------------

  it('(F5-d) swallows ack POST failure — does not rethrow', async () => {
    httpService.post.mockReturnValue(throwError(() => new Error('network timeout')));

    await expect(
      consumer.consume({ body: { specversion: '1.0' }, messageId: MESSAGE_ID }),
    ).resolves.toBeUndefined();

    expect(ingestHandler.ingest).toHaveBeenCalledTimes(1);
    expect(httpService.post).toHaveBeenCalledTimes(1);
  });

  // -------------------------------------------------------------------------
  // F6: connectionId threaded through consume() → ingest()
  // -------------------------------------------------------------------------

  it('(F6) passes connectionId to ingest() when provided', async () => {
    httpService.post.mockReturnValue(of({ status: 200, data: {} }));

    await consumer.consume(
      { body: { specversion: '1.0' }, messageId: MESSAGE_ID },
      'conn-uuid-abc',
    );

    expect(ingestHandler.ingest).toHaveBeenCalledWith({ specversion: '1.0' }, 'conn-uuid-abc');
  });

  it('(F6) passes null connectionId to ingest() when not provided', async () => {
    httpService.post.mockReturnValue(of({ status: 200, data: {} }));

    await consumer.consume({ body: { specversion: '1.0' }, messageId: MESSAGE_ID });

    expect(ingestHandler.ingest).toHaveBeenCalledWith({ specversion: '1.0' }, null);
  });

  // -------------------------------------------------------------------------
  // pull() — connectionId sourced from env (D3)
  // -------------------------------------------------------------------------

  describe('pull()', () => {
    const POLL_RESPONSE = of({
      status: 200,
      data: { specversion: '1.0' },
      headers: { 'x-message-id': 'msg-p1' },
    });

    beforeEach(() => {
      httpService.get.mockReturnValue(POLL_RESPONSE);
      httpService.post.mockReturnValue(of({ status: 200, data: {} }));
    });

    it('(pull-a) called with undefined → reads SAP_CONNECTION_ID from config and threads it', async () => {
      await consumer.pull(undefined);

      expect(ingestHandler.ingest).toHaveBeenCalledWith({ specversion: '1.0' }, CONNECTION_LABEL);
    });

    it('(pull-b) called with explicit null → does NOT read config and threads null', async () => {
      await consumer.pull(null);

      expect(ingestHandler.ingest).toHaveBeenCalledWith({ specversion: '1.0' }, null);
    });

    it('(pull-c) called with a string label → threads it to ingest() without reading config', async () => {
      await consumer.pull('OVERRIDE-LABEL');

      expect(ingestHandler.ingest).toHaveBeenCalledWith({ specversion: '1.0' }, 'OVERRIDE-LABEL');
    });

    it('(pull-d) SAP_CONNECTION_ID unset → threads null to ingest()', async () => {
      // Build a consumer with no SAP_CONNECTION_ID in config.
      const moduleRef: TestingModule = await Test.createTestingModule({
        providers: [
          SapEventMeshConsumer,
          { provide: AUDITING_HTTP_MONITOR, useValue: { createHttpService: () => httpService } },
          { provide: ConfigService, useValue: buildConfigService(undefined) },
          { provide: SapIngestHandler, useValue: ingestHandler },
        ],
      }).compile();

      const consumerNoLabel = moduleRef.get(SapEventMeshConsumer);

      await consumerNoLabel.pull(undefined);

      expect(ingestHandler.ingest).toHaveBeenCalledWith({ specversion: '1.0' }, null);
    });
  });
});
