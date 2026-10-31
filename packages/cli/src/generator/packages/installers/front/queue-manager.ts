import type { FrontPackageInstallerContext } from '../../front-package-installer.js';

import {
  formatFrontWorkspaceFiles,
  safeRun,
} from '../../front-package-helpers.js';

/**
 * Queue Manager FRONTEND package installer.
 *
 * Runs after the `queue-manager` template tree has been copied by
 * `addFrontPackage`. Wires the bounded context into the three shared
 * composition-root files via the idempotent CodeWriter methods:
 *
 * 1. `declareFrontBoundedContext()` — lazy route in `routes.ts`.
 * 2. `registerFrontNavigation()` — nav import + spread in `navigation-data.ts`.
 * 3. `registerBcAggregatorInNavMain(srcDirectory, bc)` — icons spread in `nav-main.ts`.
 * 4. `registerWidgetProviders(srcDirectory, bc)` — widgets import + spread in `aurora-widget.providers.ts`,
 *    regardless of the dashboard. Outside `safeRun` on purpose: a skipped registration would be an
 *    invisible failure, so a missing aggregator fails the install.
 * 5. Consumer-Prettier format pass on the touched files (cosmetic, non-fatal).
 *
 * MUST NOT:
 * - Add npm dependencies.
 * - Regenerate the icons aggregator: the template ships
 *   `queue-manager-icons.providers.ts` as a static file, so step 3 only needs to
 *   register the spread, not rewrite the aggregator from the navigation file.
 *
 * Returns a concise post-install banner surfaced by the `add` command after
 * `spinner.succeed()`.
 */
export default async function install(
  ctx: FrontPackageInstallerContext,
): Promise<string> {
  const bc = 'queue-manager';
  const cw = ctx.codeWriterFor(bc);

  await safeRun(`declareFrontBoundedContext(${bc})`, () =>
    cw.declareFrontBoundedContext(),
  );

  await safeRun(`registerFrontNavigation(${bc})`, () =>
    cw.registerFrontNavigation(),
  );

  await safeRun(`registerBcAggregatorInNavMain(${bc})`, () =>
    cw.registerBcAggregatorInNavMain(ctx.srcDirectory, bc),
  );

  await cw.registerWidgetProviders(ctx.srcDirectory, bc);

  await formatFrontWorkspaceFiles(ctx, [
    'src/app/domains/admin/routes.ts',
    'src/app/domains/admin/navigation-data.ts',
    'src/app/domains/admin/layout/sidebar/nav-main.ts',
    'src/app/aurora-widget.providers.ts',
  ]);

  return 'Queue Manager frontend installed — routed, in the sidebar, and its icons registered.';
}
