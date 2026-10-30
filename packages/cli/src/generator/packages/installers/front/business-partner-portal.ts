import type { FrontPackageInstallerContext } from '../../front-package-installer.js';

import { formatFrontWorkspaceFiles, safeRun } from '../../front-package-helpers.js';

/**
 * Business-partner-portal FRONTEND package installer.
 *
 * Runs after the `business-partner-portal` template tree has been copied by `addFrontPackage`.
 * Wires the bounded context into the three shared composition-root files via the idempotent
 * CodeWriter methods: the lazy route (`routes.ts`), the navigation spread (`navigation-data.ts`) and
 * the icons spread (`nav-main.ts`), then runs the consumer's Prettier over them (cosmetic,
 * non-fatal).
 *
 * Returns a concise post-install message surfaced by the `add` command after `spinner.succeed()`.
 */
export default async function install(ctx: FrontPackageInstallerContext): Promise<string> {
  const bc = 'business-partner-portal';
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

  return 'Business-partner-portal frontend installed — routed, in the sidebar, and its icons registered. It requires identity (catalyst add identity), common (catalyst add common) and fiscal (catalyst add fiscal): its screens import their lists.';
}
