import type { PackageInstallerContext } from '../package-installer.js';

import {
  formatWorkspaceFiles,
  renderBanner,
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
 *
 * The package requires `identity` (the assistant modules reference IAM roles); this installer does
 * not check for it, the banner says so. Returns that banner for the `add` command to print.
 */
export default async function install(
  ctx: PackageInstallerContext,
): Promise<string> {
  await wireToolsBackend(ctx);

  await formatWorkspaceFiles(ctx, [
    'src/@bridges/bridges.module.ts',
    'src/@bridges/providers/index.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

  await runGraphqlTypes(ctx);

  const lines = [
    'Tools installed. It requires the identity package (IAM + OAuth + Tools): its assistant',
    'modules reference IAM roles. Install it BEFORE this one with `catalyst add identity`;',
    'without it the project does not compile.',
    '',
    'The assistant (off by default, key-value tools.assistant.isEnabled) needs the provider',
    'credential in backend/.env to answer:',
    '  ANTHROPIC_API_KEY',
  ];
  return renderBanner(lines);
}
