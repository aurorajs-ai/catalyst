import type { FrontPackageInstallerContext } from '../../front-package-installer.js';

import { formatFrontWorkspaceFiles, safeRun } from '../../front-package-helpers.js';

/**
 * Production Planning FRONTEND package installer.
 *
 * Runs after the `production-planning` template tree has been copied by `addFrontPackage`. Wires the
 * bounded context into the three shared composition-root files via the idempotent CodeWriter
 * methods: the lazy route (`routes.ts`), the navigation spread (`navigation-data.ts`) and the icons
 * spread (`nav-main.ts`), then runs the consumer's Prettier over them (cosmetic, non-fatal).
 *
 * MUST NOT add npm dependencies: `socket.io-client`, which the operator panel needs, ships with the
 * application scaffold.
 *
 * Returns a concise post-install message surfaced by the `add` command after `spinner.succeed()`.
 */
export default async function install(ctx: FrontPackageInstallerContext): Promise<string> {
  const bc = 'production-planning';
  const cw = ctx.codeWriterFor(bc);

  await safeRun(`declareFrontBoundedContext(${bc})`, () => cw.declareFrontBoundedContext());

  await safeRun(`registerFrontNavigation(${bc})`, () => cw.registerFrontNavigation());

  await safeRun(`registerBcAggregatorInNavMain(${bc})`, () =>
    cw.registerBcAggregatorInNavMain(ctx.srcDirectory, bc),
  );

  await formatFrontWorkspaceFiles(ctx, [
    'src/app/domains/admin/routes.ts',
    'src/app/domains/admin/navigation-data.ts',
    'src/app/domains/admin/layout/sidebar/nav-main.ts',
  ]);

  return 'Production Planning frontend installed — routed, in the sidebar, and its icons registered. It requires identity (catalyst add identity).';
}
