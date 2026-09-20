import { Injectable } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { Handler } from './handler.decorator.js';
import { KeyedHandlerRegistry } from './keyed-handler-registry.js';

// ---------------------------------------------------------------------------
// Fake handler classes — used across scenarios
// ---------------------------------------------------------------------------

@Handler('sap.BusinessPartner')
@Injectable()
class SingleKeyHandler {}

// Stacked decorators: TWO separate @Handler calls on the same class.
// A naive defineMetadata OVERWRITES on the second call → second key wins,
// first key is lost. The accumulate-on-read implementation is required to
// make BOTH keys discoverable.
@Handler('sap.Supplier')
@Handler('sap.BusinessPartner')
@Injectable()
class StackedKeysHandler {}

@Handler('order.created')
@Injectable()
class FanOutHandlerA {}

@Handler('order.created')
@Injectable()
class FanOutHandlerB {}

@Handler('order.created')
@Injectable()
class FanOutHandlerC {}

@Handler('payment.received')
@Injectable()
class ExactlyOneHandler {}

@Injectable()
class NoKeyHandler {}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function buildModule(providers: unknown[]): Promise<TestingModule> {
  const moduleRef = await Test.createTestingModule({
    imports: [DiscoveryModule],
    providers: [KeyedHandlerRegistry, ...(providers as any[])],
  }).compile();
  // init() triggers OnModuleInit lifecycle hooks (compile() alone does not).
  await moduleRef.init();
  return moduleRef;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('KeyedHandlerRegistry', () => {
  // -------------------------------------------------------------------------
  // Scenario: Provider decorated with @Handler is discovered by declared key
  // -------------------------------------------------------------------------
  describe('discovery — single key', () => {
    it('resolveAll returns the handler instance when the key matches', async () => {
      const moduleRef = await buildModule([SingleKeyHandler]);
      const registry = moduleRef.get(KeyedHandlerRegistry);
      // onModuleInit MUST have run inside compile()
      const result = registry.resolveAll('sap.BusinessPartner');
      expect(result).toHaveLength(1);
      expect(result[0]).toBeInstanceOf(SingleKeyHandler);
    });
  });

  // -------------------------------------------------------------------------
  // Scenario: Stacked decorators — same class under two different keys
  // -------------------------------------------------------------------------
  describe('stacked decorators', () => {
    it('resolveAll finds the handler under BOTH keys when decorators are stacked', async () => {
      const moduleRef = await buildModule([StackedKeysHandler]);
      const registry = moduleRef.get(KeyedHandlerRegistry);

      const byBusinessPartner = registry.resolveAll('sap.BusinessPartner');
      const bySupplier = registry.resolveAll('sap.Supplier');

      // The SAME instance must appear under both keys
      expect(byBusinessPartner).toHaveLength(1);
      expect(bySupplier).toHaveLength(1);
      expect(byBusinessPartner[0]).toBeInstanceOf(StackedKeysHandler);
      expect(bySupplier[0]).toBeInstanceOf(StackedKeysHandler);
    });
  });

  // -------------------------------------------------------------------------
  // Scenario: Fan-out — three providers for the same key → resolveAll returns 3
  // -------------------------------------------------------------------------
  describe('fan-out — multiple handlers per key', () => {
    it('resolveAll returns exactly 3 instances for a key shared by 3 handlers', async () => {
      const moduleRef = await buildModule([FanOutHandlerA, FanOutHandlerB, FanOutHandlerC]);
      const registry = moduleRef.get(KeyedHandlerRegistry);

      const result = registry.resolveAll('order.created');

      expect(result).toHaveLength(3);
      expect(result.some((h) => h instanceof FanOutHandlerA)).toBe(true);
      expect(result.some((h) => h instanceof FanOutHandlerB)).toBe(true);
      expect(result.some((h) => h instanceof FanOutHandlerC)).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // Scenario: Exactly one handler for a key
  // -------------------------------------------------------------------------
  describe('exactly-one handler', () => {
    it('resolveAll returns an array of exactly 1 instance', async () => {
      const moduleRef = await buildModule([ExactlyOneHandler]);
      const registry = moduleRef.get(KeyedHandlerRegistry);

      const result = registry.resolveAll('payment.received');

      expect(result).toHaveLength(1);
      expect(result[0]).toBeInstanceOf(ExactlyOneHandler);
    });
  });

  // -------------------------------------------------------------------------
  // Scenario: Key not registered → resolveAll returns [] without throwing
  // -------------------------------------------------------------------------
  describe('missing key', () => {
    it('resolveAll returns an empty array for an unknown key without throwing', async () => {
      const moduleRef = await buildModule([SingleKeyHandler]);
      const registry = moduleRef.get(KeyedHandlerRegistry);

      expect(() => registry.resolveAll('key.inexistente')).not.toThrow();
      expect(registry.resolveAll('key.inexistente')).toEqual([]);
    });
  });

  // -------------------------------------------------------------------------
  // Scenario: Bootstrap with no @Handler providers — empty index, no error
  // -------------------------------------------------------------------------
  describe('bootstrap — no handlers registered', () => {
    it('boots without error and returns empty array for any key', async () => {
      const moduleRef = await buildModule([NoKeyHandler]);
      const registry = moduleRef.get(KeyedHandlerRegistry);

      expect(registry.resolveAll('anything')).toEqual([]);
    });
  });

  // -------------------------------------------------------------------------
  // Scenario: Isolation — module compiles with no BC imported
  // (Task 2.3 — the isolation test)
  // -------------------------------------------------------------------------
  describe('isolation — no BC or @app dependencies', () => {
    it('boots standalone with only DiscoveryModule and returns [] on empty registry', async () => {
      // Build a minimal module: only DiscoveryModule (no BC, no @app import)
      const isolatedModule = await Test.createTestingModule({
        imports: [DiscoveryModule],
        providers: [KeyedHandlerRegistry],
      }).compile();
      // init() triggers OnModuleInit lifecycle hooks
      await isolatedModule.init();

      const registry = isolatedModule.get(KeyedHandlerRegistry);

      expect(registry.resolveAll('any.key')).toEqual([]);
    });
  });
});
