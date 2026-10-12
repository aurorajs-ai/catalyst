import {
  AuthenticationModule
} from '@aurora/modules/index.js';
import { Global, Module } from '@nestjs/common';

/**
 * Composition root for cross-bounded-context dependencies (zero-leak variant).
 *
 * Imports the supplier modules where the cross-BC adapters live (registered in their
 * own @bridges/<supplier-bc>/<module>/adapters/ folders and exported from each supplier module).
 * Registers ONLY the bridge entries — the provider mappings that bind port tokens to the
 * adapter instances via `useExisting`. The adapters themselves are NOT providers of this
 * module; they are imported transitively through the supplier modules.
 * Exception (HR-BRIDGES-003, E3): the adapters of a supplier that ships in an optional package
 * (`IamOperatorAccountReaderAdapter`, iam being part of `identity`) are registered here, and the
 * supplier module exports only the service they inject.
 *
 * Consumers inject ports via `@Inject(<TOKEN>)` without their own NestJS module importing
 * the supplier module — this stays true under the zero-leak variant.
 *
 * `AuthenticationModule` is imported to access the exported `AuthenticationCacheInvalidatorAdapter`
 * (zero-leak variant: the adapter is registered in its supplier module, not here).
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` for the full pattern,
 * including the "Alternative pattern: zero-leak" section that documents the trade-offs
 * vs. the canonical (curated-export) variant.
 */
@Global()
@Module({
  imports: [
    AuthenticationModule
  ],
  providers: [
],
  exports: [
],
})
export class BridgesModule {}
