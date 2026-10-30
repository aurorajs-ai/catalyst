import type { FrontPackageInstallerContext } from '../../front-package-installer.js';

import { formatFrontWorkspaceFiles } from '../../front-package-helpers.js';

/**
 * Dashboard FRONTEND package installer.
 *
 * Runs after the `dashboard` template tree has been copied by `addFrontPackage`. Wires the bounded
 * context into the three shared composition-root files via the idempotent CodeWriter methods: the
 * lazy route (`routes.ts`), the navigation spread (`navigation-data.ts`) and the icons spread
 * (`nav-main.ts`), then runs the consumer's Prettier over the touched files (cosmetic, non-fatal).
 *
 * The dashboard is the widget HOST: it registers no widget and looks up no other package. Each
 * package that publishes widgets registers its own in `aurora-widget.providers.ts`.
 *
 * MUST NOT add npm dependencies.
 *
 * Returns a concise post-install message surfaced by the `add` command after `spinner.succeed()`.
 */
export default async function install(ctx: FrontPackageInstallerContext): Promise<string> {
  const bc = 'dashboard';
  const cw = ctx.codeWriterFor(bc);

  await cw.declareFrontBoundedContext();
  await cw.registerFrontNavigation();
  await cw.registerBcAggregatorInNavMain(ctx.srcDirectory, bc);

  await formatFrontWorkspaceFiles(ctx, [
    'src/app/domains/admin/routes.ts',
    'src/app/domains/admin/navigation-data.ts',
    'src/app/domains/admin/layout/sidebar/nav-main.ts',
  ]);

  return 'Dashboard frontend installed — routed at /dashboard, in the sidebar, and its icons registered. It requires identity (catalyst add identity).';
}
