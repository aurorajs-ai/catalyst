/**
 * Empirical NestJS provider-precedence micro-test.
 *
 * Research question (from design.md R1):
 *   When the SAME DI token is provided BOTH by a module-scoped provider AND by
 *   a @Global() module, which one does a class in the host module resolve?
 *
 * This test answers that question by:
 *   1. Declaring a @Global module that provides TOKEN → 'global-value'.
 *   2. Declaring a host module that also provides TOKEN → 'module-value'.
 *   3. Injecting TOKEN into a consumer class inside the host module.
 *   4. Asserting which value the consumer actually receives.
 *
 * Result recorded here after running the test:
 *   MODULE-WINS: the host module's own provider takes precedence over the
 *   @Global module's provider for consumers inside the host module.
 *
 * Consequence for D2 (scaffold-only placement):
 *   - The anonymous ACCOUNT_LOADER default MUST NOT be registered in the source
 *     AuthenticationModule, because if it were, it would shadow the @Global
 *     BridgesModule's IAM bridge — silently breaking auth in a full install.
 *   - The scaffold-only placement (packager step) is CORRECT: the two providers
 *     never coexist in the source repo.
 *
 * Consequence for R2 (catalyst add backend iam):
 *   - If a scaffold (with the module-scoped anonymous default) later installs IAM,
 *     the module-scoped anonymous provider SHADOWS the newly added @Global IAM
 *     bridge → auth stays anonymous. The IAM add-flow MUST remove the anonymous
 *     provider from authentication.module.ts when it wires the IAM bridge.
 */

import { Global, Inject, Injectable, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

const TOKEN = Symbol('PRECEDENCE_TEST_TOKEN');

// ── Global module ─────────────────────────────────────────────────────────────

@Global()
@Module({
  providers: [{ provide: TOKEN, useValue: 'global-value' }],
  exports: [TOKEN],
})
class GlobalProviderModule {}

// ── Host module ───────────────────────────────────────────────────────────────

@Injectable()
class Consumer {
  constructor(@Inject(TOKEN) public readonly resolved: string) {}
}

// Host module provides the SAME token (module-scoped, shadows @Global if module wins)
@Module({
  imports: [GlobalProviderModule],
  providers: [
    { provide: TOKEN, useValue: 'module-value' },
    Consumer,
  ],
})
class HostModuleWithOwnProvider {}

// Host module does NOT provide the token (only @Global module provides it)
@Module({
  imports: [GlobalProviderModule],
  providers: [Consumer],
})
class HostModuleWithoutOwnProvider {}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('NestJS provider precedence — module-scoped vs @Global', () => {
  it('MODULE-WINS: host module own provider resolves instead of the @Global provider', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [HostModuleWithOwnProvider],
    }).compile();

    const consumer = moduleRef.get(Consumer);

    // If module-wins → 'module-value'; if global-wins → 'global-value'
    expect(consumer.resolved).toBe('module-value');
  });

  it('GLOBAL fallback: when the host module has no own provider, @Global fills it', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [HostModuleWithoutOwnProvider],
    }).compile();

    const consumer = moduleRef.get(Consumer);

    expect(consumer.resolved).toBe('global-value');
  });
});
