/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import { FieldSchema } from '@aurorajs.dev/core-back';
import { projectFieldSchemas, projectMcpModules } from '../../project.composition.js';

/**
 * Assembly point of `aggregateName` -> `FieldSchema[]`, forwarded through `CoreModule.forRoot()` to
 * the masked-property query guard. Every aggregate is registered, not only those declaring a
 * secret: the guard walks relation edges through the PARENT's schema, so an unregistered parent
 * leaves every masked child behind it queryable. Each key is the `aggregateName` of the generated
 * repository; imports go through each module's public `domain` barrel. It lives in @config/
 * because it imports from `@app/**` (HR-PORTS-001).
 */
export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
  ...projectFieldSchemas,
};

/**
 * Assembly point of the MCP module entries (`hasMcp: true`) the MCP server lists: the entries of your
 * own modules, registered by `catalyst generate` in `projectMcpModules` of `project.composition.ts`.
 */
export const auroraMcpModules = [...projectMcpModules];
