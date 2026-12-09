/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import { AuthenticationModule } from '@aurora/modules/index.js';
import { Global, Module } from '@nestjs/common';
import { projectBridges } from '../project.composition.js';

/**
 * Composition root for cross-bounded-context dependencies (zero-leak variant).
 *
 * Imports the supplier modules whose adapters live in their own @bridges/<bc>/<module>/adapters/
 * folders, and registers the bridge entries that bind port tokens to adapters through
 * `useExisting`. Exception (HR-BRIDGES-004, E3): an adapter whose supplier ships in a package
 * installable without its consumer lives in the consumer's @bridges/ and is provided here.
 *
 * Consumers inject ports via `@Inject(<TOKEN>)` without importing the supplier module; only the
 * tokens are exported (HR-BRIDGES-004).
 *
 * `AuthenticationModule` gives access to the exported `AuthenticationCacheInvalidatorAdapter`.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` for the full pattern.
 */
@Global()
@Module({
  imports: [AuthenticationModule, ...projectBridges.imports],
  providers: [...projectBridges.providers],
  exports: [...projectBridges.exports],
})
export class BridgesModule {}
