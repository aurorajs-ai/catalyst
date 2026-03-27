import type { PackageInstallerContext } from '../package-installer.js';

import { CallExpressionDriver } from '../../engine/code-writer/drivers/call-expression.driver.js';
import { ImportDriver } from '../../engine/code-writer/drivers/import.driver.js';
import { declareBackPackageModule, runGraphqlTypes } from '../package-helpers.js';

export default async function install(ctx: PackageInstallerContext): Promise<void> {
  await ctx.install(['nestjs-i18n']);

  declareBackPackageModule(ctx, 'IamModule', '@app/modules/iam/iam.module');

  // auth.decorator: replace UseGuards argument with AuthorizationPermissionsGuard
  const authDecorator = ctx.sourceFile('app', 'shared', 'decorators', 'auth.decorator.ts');

  ImportDriver.createImportItems(
    authDecorator,
    '@app/modules/iam/shared/guards/authorization-permissions.guard',
    ['AuthorizationPermissionsGuard'],
  );

  const callExpr = CallExpressionDriver.findCallExpression(authDecorator, 'UseGuards');
  if (callExpr) {
    CallExpressionDriver.removeAllArguments(callExpr);
    CallExpressionDriver.addArgument(callExpr, 'AuthorizationPermissionsGuard');
  }

  authDecorator.saveSync();

  await runGraphqlTypes(ctx);
}
