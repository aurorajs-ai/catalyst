/**
 * The developer-owned composition file of the backend: the ONE place where this project registers
 * its own wiring. Generated composition files (`app.module.ts`, `bridges.module.ts`,
 * `aurora-drizzle-schema.ts`, `aurora-field-schemas.ts`) import these exports and spread them after
 * the entries of the installed packages, so an install never rewrites what you put here.
 *
 * Belongs here: the modules of your bounded contexts, their Drizzle schema and relations, their
 * aggregate field schemas and the bridge providers they need.
 * Does NOT belong here: anything owned by a package (`catalyst add` registers it for you), and
 * cross-bounded-context Drizzle relations, which stay in `aurora-drizzle-schema.ts` (HR-BRIDGES-003).
 */
import type { FieldSchema } from '@aurorajs.dev/core-back';
import type { ModuleMetadata } from '@nestjs/common';

/** Modules spread last into `AppModule.imports`. */
export const projectModules: NonNullable<ModuleMetadata['imports']> = [];

/** Drizzle tables of your bounded contexts, spread last into `auroraDrizzleSchema`. */
export const projectDrizzleSchema = {};

/** Drizzle relations of your bounded contexts, spread last into `auroraDrizzleRelations`. */
export const projectDrizzleRelations = {};

/** Field schemas by aggregate name, spread last into `auroraFieldSchemas`. */
export const projectFieldSchemas: Record<string, FieldSchema[]> = {};

/** Entries spread last into the matching array of `BridgesModule`. */
export const projectBridges: Required<Pick<ModuleMetadata, 'imports' | 'providers' | 'exports'>> = {
  imports: [],
  providers: [],
  exports: [],
};
