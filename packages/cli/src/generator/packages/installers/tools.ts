import type { PackageInstallerContext } from '../package-installer.js';

import {
  formatWorkspaceFiles,
  runGraphqlTypes,
  wireToolsBackend,
} from '../package-helpers.js';

/**
 * Tools package installer (backend half).
 *
 * Runs after the `tools` template tree has been copied by `addBackPackage`. Wires the bounded
 * context through `wireToolsBackend` (the same function the identity installer runs), formats the
 * four files it touched, and regenerates the GraphQL typings last so the `@api/tools` schemas are
 * already on disk.
 *
 * MUST NOT install npm dependencies: every runtime dependency of `tools` is already in the
 * scaffold's `package.json`.
 */
export default async function install(
  ctx: PackageInstallerContext,
): Promise<void> {
  await wireToolsBackend(ctx);

  await formatWorkspaceFiles(ctx, [
    'src/@bridges/bridges.module.ts',
    'src/@bridges/providers/index.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

  await runGraphqlTypes(ctx);
}
