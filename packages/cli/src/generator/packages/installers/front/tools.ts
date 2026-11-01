import type { FrontPackageInstallerContext } from '../../front-package-installer.js';

import {
  formatFrontWorkspaceFiles,
  wireToolsFrontend,
} from '../../front-package-helpers.js';

/**
 * Tools FRONTEND package installer.
 *
 * Runs after the `tools` template tree has been copied by `addFrontPackage`. Wires the bounded
 * context through `wireToolsFrontend` (the same function the identity installer runs): route,
 * sidebar navigation, icons, the `CustomFieldCatalogService` binding in `aurora.provider.ts` and
 * the assistant chat mount in the admin layout, which the packager strips from the scaffold. Then
 * formats the files it touched.
 *
 * MUST NOT add npm dependencies.
 *
 * Returns a concise post-install banner surfaced by the `add` command after
 * `spinner.succeed()`.
 */
export default async function install(
  ctx: FrontPackageInstallerContext,
): Promise<string> {
  await wireToolsFrontend(ctx);

  await formatFrontWorkspaceFiles(ctx, [
    'src/app/domains/admin/routes.ts',
    'src/app/domains/admin/navigation-data.ts',
    'src/app/domains/admin/layout/sidebar/nav-main.ts',
    'src/app/aurora.provider.ts',
    'src/app/domains/admin/layout/layout.component.ts',
  ]);

  return 'Tools frontend installed — routed, in the sidebar, and its custom-field catalog adapter is bound. It requires identity: install it with `catalyst add identity` first, the assistant screens select IAM roles.';
}
