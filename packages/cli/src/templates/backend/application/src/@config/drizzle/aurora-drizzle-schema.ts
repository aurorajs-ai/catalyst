/**
 * @aurora-catalyst-generated
 * @source cliter/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import { defineRelationsPart } from 'drizzle-orm';
import { projectDrizzleRelations, projectDrizzleSchema } from '../../project.composition.js';

export const auroraDrizzleSchema = {
  ...projectDrizzleSchema,
};

/**
 * Cross-BC relations (HR-BRIDGES-003, E2), generated from the `relations` of the package manifests.
 * They live here and nowhere else: each `<bc>.relations.ts` resolves `defineRelations` over its own
 * schema, so a relation to another BC's table is inexpressible there, and RQB v2 resolves the
 * relations object once, at the call site that declares the merged schema. Every bounded context's
 * tables live in ONE Postgres database behind ONE Drizzle engine; a context split would have to
 * unwind every entry below.
 */
const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({}));

export const auroraDrizzleRelations = {
  ...projectDrizzleRelations,
};
