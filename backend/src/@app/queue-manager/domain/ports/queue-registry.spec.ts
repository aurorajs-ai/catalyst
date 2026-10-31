/**
 * Queue registry — wiring spec.
 *
 * Compiles the REAL `QUEUE_REGISTRY_PROVIDERS` (the array QueueManagerModule spreads into its
 * providers) with fake `QueueDeclarationModule.forFeature` contributions, so the four tokens are
 * proven to be built from what bounded contexts declare, whatever the import order.
 *
 * Would this spec have caught the boot crash "Nest can't resolve dependencies of
 * QUEUE_REGISTRY_AGGREGATOR_TOKEN"? Yes: compile() throws the same error if a token the registry
 * needs (including QUEUE_DECLARATIONS_TOKEN or DiscoveryService) is out of scope.
 */
import type { QueueDeclaration } from '@aurora/modules/queue-declaration/index.js';
import { QueueDeclarationModule } from '@aurora/modules/queue-declaration/index.js';
import type { DynamicModule } from '@nestjs/common';
import { Inject, Injectable, Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { QUEUE_REGISTRY_PROVIDERS } from '../../queue-registry.providers.js';
import type { QueueRetentionPolicy } from './queue-inspector.port.js';
import {
  QUEUE_CONCURRENCY_TOKEN,
  QUEUE_NAMES_TOKEN,
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
  QUEUE_RETENTION_TOKEN,
} from './queue-registry.token.js';

@Injectable()
class RegistryProbe {
  constructor(
    @Inject(QUEUE_NAMES_TOKEN) readonly names: string[],
    @Inject(QUEUE_REGISTRY_AGGREGATOR_TOKEN) readonly aggregated: string[],
    @Inject(QUEUE_RETENTION_TOKEN) readonly retention: Record<string, QueueRetentionPolicy>,
    @Inject(QUEUE_CONCURRENCY_TOKEN) readonly concurrency: Record<string, number>,
  ) {}
}

@Module({
  imports: [DiscoveryModule],
  providers: [...QUEUE_REGISTRY_PROVIDERS, RegistryProbe],
  exports: [RegistryProbe],
})
class RegistryModule {}

const alpha: QueueDeclaration = {
  name: 'alpha',
  concurrency: 1,
  retention: { completed: { count: 11, age: 111 }, failed: { count: 22, age: 222 } },
};
const beta: QueueDeclaration = {
  name: 'beta',
  concurrency: 3,
  retention: { completed: { count: 33 }, failed: { age: 444 } },
};
const gamma: QueueDeclaration = {
  name: 'gamma',
  concurrency: 2,
  retention: { completed: { count: 55 }, failed: { count: 66 } },
};

const declarationModules = (): DynamicModule[] => [
  QueueDeclarationModule.forFeature([alpha, beta]),
  QueueDeclarationModule.forFeature([gamma]),
];

async function compileWith(imports: (DynamicModule | typeof RegistryModule)[]) {
  const moduleRef = await Test.createTestingModule({ imports }).compile();
  return { moduleRef, probe: moduleRef.get(RegistryProbe, { strict: false }) };
}

describe('Queue registry — built from the declared queues', () => {
  const orders: [string, () => (DynamicModule | typeof RegistryModule)[]][] = [
    ['registry before the declarations', () => [RegistryModule, ...declarationModules()]],
    ['registry after the declarations', () => [...declarationModules(), RegistryModule]],
  ];

  describe.each(orders)('imported with the %s', (_label, imports) => {
    it('holds the declared names in the names token and the aggregator', async () => {
      const { moduleRef, probe } = await compileWith(imports());

      expect([...probe.names].sort()).toEqual(['alpha', 'beta', 'gamma']);
      expect([...probe.aggregated].sort()).toEqual(['alpha', 'beta', 'gamma']);
      await moduleRef.close();
    });

    it('holds each declared retention, equal to its declaration', async () => {
      const { moduleRef, probe } = await compileWith(imports());

      expect(probe.retention).toEqual({
        alpha: alpha.retention,
        beta: beta.retention,
        gamma: gamma.retention,
      });
      await moduleRef.close();
    });

    it('holds each declared concurrency', async () => {
      const { moduleRef, probe } = await compileWith(imports());

      expect(probe.concurrency).toEqual({ alpha: 1, beta: 3, gamma: 2 });
      await moduleRef.close();
    });
  });

  it('fails the boot naming the queue when two declarations share a name', async () => {
    await expect(
      compileWith([
        RegistryModule,
        QueueDeclarationModule.forFeature([alpha]),
        QueueDeclarationModule.forFeature([{ ...gamma, name: 'alpha' }]),
      ]),
    ).rejects.toThrow(/"alpha"/);
  });

  it('boots with empty maps when no bounded context declares a queue', async () => {
    const { moduleRef, probe } = await compileWith([RegistryModule]);

    expect(probe.names).toEqual([]);
    expect(probe.aggregated).toEqual([]);
    expect(probe.retention).toEqual({});
    expect(probe.concurrency).toEqual({});
    await moduleRef.close();
  });
});
