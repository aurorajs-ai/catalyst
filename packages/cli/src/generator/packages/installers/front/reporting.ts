import type { FrontPackageInstallerContext } from '../../front-package-installer.js';

import { formatFrontWorkspaceFiles, registerWidgetProviders } from '../../front-package-helpers.js';

/**
 * Reporting FRONTEND package installer.
 *
 * Runs after the `reporting` template tree has been copied by `addFrontPackage`. Wires the bounded
 * context into the three shared composition-root files via the idempotent CodeWriter methods: the
 * lazy route (`routes.ts`), the navigation spread (`navigation-data.ts`) and the icons spread
 * (`nav-main.ts`), registers the reporting widgets in `aurora-widget.providers.ts` (regardless of
 * the dashboard: the widgets are a framework primitive and the registration does not need the host),
 * then runs the consumer's Prettier over the touched files (cosmetic, non-fatal).
 *
 * MUST NOT add npm dependencies.
 *
 * Returns a concise post-install message surfaced by the `add` command after `spinner.succeed()`.
 */
export default async function install(ctx: FrontPackageInstallerContext): Promise<string> {
  const bc = 'reporting';
  const cw = ctx.codeWriterFor(bc);

  await cw.declareFrontBoundedContext();
  await cw.registerFrontNavigation();
  await cw.registerBcAggregatorInNavMain(ctx.srcDirectory, bc);

  registerWidgetProviders(ctx, bc);

  await formatFrontWorkspaceFiles(ctx, [
    'src/app/domains/admin/routes.ts',
    'src/app/domains/admin/navigation-data.ts',
    'src/app/domains/admin/layout/sidebar/nav-main.ts',
    'src/app/aurora-widget.providers.ts',
  ]);

  return 'Reporting frontend installed — routed, in the sidebar, and its icons registered. It requires identity (catalyst add identity).';
}
