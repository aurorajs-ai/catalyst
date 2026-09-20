import { Injectable, Provider } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { Dispatchable, EventDispatcher } from './event-dispatcher.js';
import { Handler } from './handler.decorator.js';
import { KeyedHandlerRegistry } from './keyed-handler-registry.js';

// ---------------------------------------------------------------------------
// Fake Dispatchable handlers — used across scenarios
// ---------------------------------------------------------------------------

@Handler('partner.created')
@Injectable()
class PartnerCreatedHandlerA implements Dispatchable<{ id: string }> {
  readonly calls: { id: string }[] = [];

  async handle(payload: { id: string }): Promise<void> {
    this.calls.push(payload);
  }
}

@Handler('partner.created')
@Injectable()
class PartnerCreatedHandlerB implements Dispatchable<{ id: string }> {
  readonly calls: { id: string }[] = [];

  async handle(payload: { id: string }): Promise<void> {
    this.calls.push(payload);
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function buildModule(providers: Provider[]): Promise<TestingModule> {
  const moduleRef = await Test.createTestingModule({
    imports: [DiscoveryModule],
    providers: [KeyedHandlerRegistry, EventDispatcher, ...providers],
  }).compile();
  // init() triggers OnModuleInit lifecycle hooks (compile() alone does not).
  await moduleRef.init();
  return moduleRef;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('EventDispatcher', () => {
  // -------------------------------------------------------------------------
  // Scenario: fan-out — dispatch calls handle on every registered handler
  // -------------------------------------------------------------------------
  describe('fan-out — all handlers for the key receive the payload', () => {
    it('calls handle(payload) on EVERY handler registered under the key', async () => {
      const moduleRef = await buildModule([PartnerCreatedHandlerA, PartnerCreatedHandlerB]);
      const dispatcher = moduleRef.get(EventDispatcher);
      const handlerA = moduleRef.get(PartnerCreatedHandlerA);
      const handlerB = moduleRef.get(PartnerCreatedHandlerB);

      await dispatcher.dispatch('partner.created', { id: 'uuid-1' });

      expect(handlerA.calls).toHaveLength(1);
      expect(handlerA.calls[0]).toEqual({ id: 'uuid-1' });
      expect(handlerB.calls).toHaveLength(1);
      expect(handlerB.calls[0]).toEqual({ id: 'uuid-1' });
    });
  });

  // -------------------------------------------------------------------------
  // Scenario: registration order — handlers run in the order registered
  // -------------------------------------------------------------------------
  describe('registration order — handlers run in the order they were registered', () => {
    it('invokes handlers in the order they were registered', async () => {
      const invocationOrder: string[] = [];

      @Handler('order.placed')
      @Injectable()
      class FirstHandler implements Dispatchable {
        async handle(_payload: unknown): Promise<void> {
          invocationOrder.push('first');
        }
      }

      @Handler('order.placed')
      @Injectable()
      class SecondHandler implements Dispatchable {
        async handle(_payload: unknown): Promise<void> {
          invocationOrder.push('second');
        }
      }

      const moduleRef = await Test.createTestingModule({
        imports: [DiscoveryModule],
        providers: [KeyedHandlerRegistry, EventDispatcher, FirstHandler, SecondHandler],
      }).compile();
      await moduleRef.init();

      const dispatcher = moduleRef.get(EventDispatcher);
      await dispatcher.dispatch('order.placed', {});

      // FirstHandler is declared first in providers → registered first → called first.
      expect(invocationOrder).toEqual(['first', 'second']);
    });
  });

  // -------------------------------------------------------------------------
  // Scenario: fail-fast — a throwing handler short-circuits the chain.
  //   This is the test that pins the sequential, fail-fast contract: under a
  //   `Promise.all` implementation BOTH handler bodies would run synchronously
  //   (so 'later' would be recorded) before the rejection surfaced. Sequential
  //   `for...of await` rejects on the first handler and never reaches the next.
  // -------------------------------------------------------------------------
  describe('fail-fast — a throwing handler propagates and stops the chain', () => {
    it('rejects with the handler error and does NOT call later handlers', async () => {
      const invoked: string[] = [];

      @Handler('payment.failed')
      @Injectable()
      class ThrowingHandler implements Dispatchable {
        async handle(_payload: unknown): Promise<void> {
          invoked.push('throwing');
          throw new Error('boom');
        }
      }

      @Handler('payment.failed')
      @Injectable()
      class LaterHandler implements Dispatchable {
        async handle(_payload: unknown): Promise<void> {
          invoked.push('later');
        }
      }

      const moduleRef = await Test.createTestingModule({
        imports: [DiscoveryModule],
        providers: [KeyedHandlerRegistry, EventDispatcher, ThrowingHandler, LaterHandler],
      }).compile();
      await moduleRef.init();

      const dispatcher = moduleRef.get(EventDispatcher);

      await expect(dispatcher.dispatch('payment.failed', {})).rejects.toThrow('boom');
      expect(invoked).toEqual(['throwing']); // LaterHandler never ran — chain short-circuited
    });
  });

  // -------------------------------------------------------------------------
  // Scenario: unknown key → no throw and zero handler calls
  // -------------------------------------------------------------------------
  describe('unknown key — safe no-op', () => {
    it('resolves without throwing and calls no handler when the key is unknown', async () => {
      const moduleRef = await buildModule([PartnerCreatedHandlerA]);
      const dispatcher = moduleRef.get(EventDispatcher);
      const handlerA = moduleRef.get(PartnerCreatedHandlerA);

      await expect(dispatcher.dispatch('key.unknown', { id: 'x' })).resolves.not.toThrow();
      expect(handlerA.calls).toHaveLength(0);
    });
  });

  // -------------------------------------------------------------------------
  // Scenario: dispatch resolves to undefined (void)
  // -------------------------------------------------------------------------
  describe('return value — void', () => {
    it('dispatch resolves to undefined', async () => {
      const moduleRef = await buildModule([PartnerCreatedHandlerA]);
      const dispatcher = moduleRef.get(EventDispatcher);

      const result = await dispatcher.dispatch('partner.created', { id: 'y' });

      expect(result).toBeUndefined();
    });
  });
});
