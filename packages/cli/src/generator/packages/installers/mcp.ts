import type { PackageInstallerContext } from '../package-installer.js';

import { declareBackPackageModule } from '../package-helpers.js';

export default async function install(ctx: PackageInstallerContext): Promise<void> {
  await ctx.install(['@modelcontextprotocol/sdk', 'zod']);
  declareBackPackageModule(ctx, 'McpModule', '@app/modules/mcp/mcp.module.js');
}
