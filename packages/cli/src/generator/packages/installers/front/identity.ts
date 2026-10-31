import type { FrontPackageInstallerContext } from '../../front-package-installer.js';

import {
  formatFrontWorkspaceFiles,
  safeRun,
  swapCurrentAccountAdapter,
  wireToolsFrontend,
} from '../../front-package-helpers.js';

/**
 * Identity (IAM + OAuth + Tools) FRONTEND package installer.
 *
 * Runs after the `iam`, `o-auth` and `tools` template trees have been copied by
 * the meta-package dispatch in `addFrontPackage`. Responsible for wiring the
 * four shared composition-root files via the three idempotent CodeWriter
 * methods, the `swapCurrentAccountAdapter` op and the shared `wireToolsFrontend`.
 *
 * Execution order (design D4):
 * 1. For each member BC (`iam`, `o-auth`):
 *    a. `declareFrontBoundedContext()` — wire lazy route in `routes.ts`.
 *    b. `registerFrontNavigation()` — add nav import + spread in `navigation-data.ts`.
 *    c. `registerBcAggregatorInNavMain(srcDirectory, bc)` — add icons spread in `nav-main.ts`.
 *    d. `registerWidgetProviders(srcDirectory, bc)` — widgets import + spread in `aurora-widget.providers.ts`,
 *       regardless of the dashboard. Outside `safeRun` on purpose: a missing aggregator fails the
 *       install instead of leaving the widgets silently unregistered. `tools` publishes none.
 * 2. Once (iam-specific): `swapCurrentAccountAdapter(ctx)` — swap provider in `aurora.provider.ts`.
 * 3. `wireToolsFrontend(ctx)` — the same tools wiring the `tools` installer runs: route, nav,
 *    icons and the `CustomFieldCatalogService` binding (`o-auth` and the custom-field forms need it).
 * 4. Consumer-Prettier format pass on all five touched files (cosmetic, non-fatal).
 *
 * MUST NOT:
 * - Add npm dependencies.
 * - Touch `domains/auth/` or `public/i18n/navigation/`.
 *
 * Returns a concise post-install banner surfaced by the `add` command after
 * `spinner.succeed()`.
 */
export default async function install(
  ctx: FrontPackageInstallerContext,
): Promise<string> {
  // 1. Wire routes / nav / icons for each member BC (both idempotent)
  for (const bc of ['iam', 'o-auth']) {
    const cw = ctx.codeWriterFor(bc);

    // eslint-disable-next-line no-await-in-loop
    await safeRun(`declareFrontBoundedContext(${bc})`, () =>
      cw.declareFrontBoundedContext(),
    );

    // eslint-disable-next-line no-await-in-loop
    await safeRun(`registerFrontNavigation(${bc})`, () =>
      cw.registerFrontNavigation(),
    );

    // eslint-disable-next-line no-await-in-loop
    await safeRun(`registerBcAggregatorInNavMain(${bc})`, () =>
      cw.registerBcAggregatorInNavMain(ctx.srcDirectory, bc),
    );

    // eslint-disable-next-line no-await-in-loop
    await cw.registerWidgetProviders(ctx.srcDirectory, bc);
  }

  // 2. Swap the CurrentAccountService provider to use the IAM adapter (iam-specific, idempotent)
  await safeRun('swapCurrentAccountAdapter', () => swapCurrentAccountAdapter(ctx));

  // 3. Tools wiring, shared with the frontend `tools` installer (idempotent)
  await wireToolsFrontend(ctx);

  // 4. Consumer-Prettier format pass on the touched shared files (non-fatal)
  await formatFrontWorkspaceFiles(ctx, [
    'src/app/domains/admin/routes.ts',
    'src/app/domains/admin/navigation-data.ts',
    'src/app/domains/admin/layout/sidebar/nav-main.ts',
    'src/app/aurora.provider.ts',
    'src/app/aurora-widget.providers.ts',
    'src/app/domains/admin/layout/layout.component.ts',
  ]);

  return 'Identity (IAM + OAuth + Tools) frontend installed — iam, o-auth and tools routed and in the sidebar, the IAM current-account adapter is active, and the tools custom-field catalog adapter is bound.';
}
