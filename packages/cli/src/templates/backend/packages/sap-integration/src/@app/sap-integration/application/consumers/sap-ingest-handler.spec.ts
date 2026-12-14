import { SapIntegrationCreateSapEventLogService } from '@app/sap-integration/sap-event-log/index.js';
import { RequestContext, RequestContextNotOpenError } from '@aurorajs.dev/core-back';
import { SAP_SYNC_QUEUE } from '@config/bullmq/index.js';
import { getQueueToken } from '@nestjs/bullmq';
import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { SapIngestHandler } from './sap-ingest-handler.js';

const inContext = <T>(fn: () => T): T =>
  RequestContext.run(
    {
      correlationId: 'corr-producer',
      actor: { kind: 'account', id: 'account-producer' },
      impersonatedBy: null,
      tenants: ['tenant-producer'],
    },
    fn,
  );

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeEnvelope(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    specversion: '1.0',
    id: 'evt-001',
    type: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
    time: '2026-06-22T12:00:00.000Z',
    source: '/sap/s4/em/BusinessPartner',
    data: { BusinessPartner: '1000667' },
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

let createService: { main: Mock };
let bullQueue: { add: Mock };

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('SapIngestHandler', () => {
  let handler: SapIngestHandler;

  beforeEach(async () => {
    vi.clearAllMocks();

    createService = { main: vi.fn().mockResolvedValue(undefined) };
    bullQueue = { add: vi.fn().mockResolvedValue({ id: 'job-1' }) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SapIngestHandler,
        {
          provide: SapIntegrationCreateSapEventLogService,
          useValue: createService,
        },
        {
          provide: getQueueToken(SAP_SYNC_QUEUE),
          useValue: bullQueue,
        },
      ],
    }).compile();

    handler = module.get(SapIngestHandler);
  });

  // -------------------------------------------------------------------------
  // Scenario 1: new event — persist + enqueue
  // -------------------------------------------------------------------------

  it('persists event with status=RECEIVED and enqueues a BullMQ job for a new eventId', async () => {
    const envelope = makeEnvelope();

    await inContext(() => handler.ingest(envelope));

    // Must have called createService.main once with the mapped payload
    expect(createService.main).toHaveBeenCalledTimes(1);
    const createCall = createService.main.mock.calls[0][0];
    expect(createCall).toMatchObject({
      eventId: 'evt-001',
      type: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
      time: '2026-06-22T12:00:00.000Z',
      source: '/sap/s4/em/BusinessPartner',
      payload: { BusinessPartner: '1000667' },
      status: 'RECEIVED',
      attempts: 0,
    });
    // Must have a generated UUID for the primary key
    expect(typeof createCall.id).toBe('string');
    expect(createCall.id.length).toBeGreaterThan(0);

    // Must have enqueued exactly one job
    expect(bullQueue.add).toHaveBeenCalledTimes(1);
    const [, jobData] = bullQueue.add.mock.calls[0];
    expect(jobData.event).toMatchObject({
      id: 'evt-001',
      type: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
      time: '2026-06-22T12:00:00.000Z',
      source: '/sap/s4/em/BusinessPartner',
      data: { BusinessPartner: '1000667' },
    });
  });

  // -------------------------------------------------------------------------
  // Scenario 2: duplicate eventId — ack without insert or enqueue
  // -------------------------------------------------------------------------

  it('discards a duplicate eventId without inserting or enqueuing', async () => {
    // createService throws the unique-constraint ConflictException that core-back emits
    const uniqueConflict = new ConflictException({
      statusCode: 409,
      error: 'Conflict',
      message: 'Validation isUnique on eventId failed',
      translation: 'Errors.UniqueConstraint',
      params: { field: 'eventId', value: 'evt-001' },
    });
    createService.main.mockRejectedValue(uniqueConflict);

    await inContext(() => handler.ingest(makeEnvelope()));

    expect(createService.main).toHaveBeenCalledTimes(1);
    // No enqueue should happen for a duplicate
    expect(bullQueue.add).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Scenario 3: persistence failure (not a duplicate) blocks the ack
  // -------------------------------------------------------------------------

  it('propagates a non-duplicate persistence failure so the message is NOT acked', async () => {
    const dbError = new Error('DB connection lost');
    createService.main.mockRejectedValue(dbError);

    await expect(inContext(() => handler.ingest(makeEnvelope()))).rejects.toThrow(
      'DB connection lost',
    );

    expect(bullQueue.add).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Scenario 4: invalid CloudEvents envelope — log + discard, queue not blocked
  // -------------------------------------------------------------------------

  it('discards and does not throw for a message with an invalid CloudEvents envelope', async () => {
    const invalidEnvelopes = [
      // missing specversion
      { id: 'x', type: 't', time: 't', source: 's', data: {} },
      // wrong specversion
      makeEnvelope({ specversion: '2.0' }),
      // missing id
      makeEnvelope({ id: undefined }),
      // missing type
      makeEnvelope({ type: undefined }),
      // missing source
      makeEnvelope({ source: undefined }),
      // null
      null,
      // not an object
      'raw-string',
    ];

    for (const bad of invalidEnvelopes) {
      await expect(
        inContext(() => handler.ingest(bad as Record<string, unknown>)),
      ).resolves.toBeUndefined();
    }

    expect(createService.main).not.toHaveBeenCalled();
    expect(bullQueue.add).not.toHaveBeenCalled();
  });

  describe('request context envelope', () => {
    it('carries the producer context in the job data under __requestContext', async () => {
      await inContext(() => handler.ingest(makeEnvelope()));

      const [, jobData] = bullQueue.add.mock.calls[0];
      expect(jobData).toMatchObject({
        connectionId: null,
        __requestContext: {
          correlationId: 'corr-producer',
          actor: { kind: 'account', id: 'account-producer' },
          impersonatedBy: null,
          tenants: ['tenant-producer'],
        },
      });
      expect(jobData.event.id).toBe('evt-001');
    });

    it('throws outside a context and adds no job', async () => {
      await expect(handler.ingest(makeEnvelope())).rejects.toThrow(RequestContextNotOpenError);

      expect(bullQueue.add).not.toHaveBeenCalled();
    });
  });
});
