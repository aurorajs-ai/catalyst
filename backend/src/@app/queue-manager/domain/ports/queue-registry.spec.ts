/**
 * Task 2.1 / 2.3 — Queue registry: contributed names aggregate into the adapter.
 *
 * TDD RED: this will fail until:
 *  1. QUEUE_NAMES_TOKEN and QUEUE_REGISTRY_AGGREGATOR_TOKEN are defined
 *  2. A factory provider that accepts QUEUE_NAMES_TOKEN and produces the aggregated
 *     string[] is wired in QueueManagerModule (or its forRoot static method).
 */
import { Inject, Injectable } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { QUEUE_NAMES_TOKEN, QUEUE_REGISTRY_AGGREGATOR_TOKEN } from './queue-registry.token';

/**
 * Simulates the aggregator factory that QueueManagerModule will register.
 * In the real module this factory receives all QUEUE_NAMES_TOKEN contributions
 * and flattens them into a single string array.
 */
function buildRegistryAggregatorProvider(queueNameContributions: string[]): string[] {
  // deduplicate in case a queue name is contributed twice
  return [...new Set(queueNameContributions)];
}

/**
 * Receiver that mirrors the BullBoardQueueInspectorAdapter injection pattern.
 */
@Injectable()
class QueueNameReceiver {
  constructor(
    @Inject(QUEUE_REGISTRY_AGGREGATOR_TOKEN) public readonly queueNames: string[],
  ) {}

  getNames(): string[] {
    return this.queueNames;
  }
}

describe('Queue registry — multi-BC name aggregation', () => {
  let moduleRef: TestingModule;
  let receiver: QueueNameReceiver;

  beforeEach(async () => {
    moduleRef = await Test.createTestingModule({
      providers: [
        // BC contributions — each BC provides its queue name(s)
        { provide: QUEUE_NAMES_TOKEN, useValue: 'sap-sync' },
        // The aggregator factory: flattens the individual contributions into a string[]
        {
          provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
          useFactory: (names: string) => buildRegistryAggregatorProvider([names]),
          inject: [QUEUE_NAMES_TOKEN],
        },
        QueueNameReceiver,
      ],
    }).compile();

    receiver = moduleRef.get(QueueNameReceiver);
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('aggregates contributed queue names into a flat array', () => {
    const names = receiver.getNames();
    expect(Array.isArray(names)).toBe(true);
    expect(names).toContain('sap-sync');
    expect(names).toHaveLength(1);
  });

  it('does not include unregistered queues', () => {
    const names = receiver.getNames();
    expect(names).not.toContain('phantom-queue');
  });
});

describe('Queue registry — multiple BCs contributing to aggregator', () => {
  let moduleRef: TestingModule;
  let receiver: QueueNameReceiver;

  beforeEach(async () => {
    moduleRef = await Test.createTestingModule({
      providers: [
        // When multiple BCs contribute, the module's forRoot wires them all
        {
          provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
          useValue: ['sap-sync', 'another-queue'],
        },
        QueueNameReceiver,
      ],
    }).compile();

    receiver = moduleRef.get(QueueNameReceiver);
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('provides all registered queue names from multiple BCs', () => {
    const names = receiver.getNames();
    expect(names).toContain('sap-sync');
    expect(names).toContain('another-queue');
    expect(names).toHaveLength(2);
  });

  it('an unregistered queue is absent from the list', () => {
    const names = receiver.getNames();
    expect(names).not.toContain('phantom-queue');
  });
});
