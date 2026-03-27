import type { PackageInstallerContext } from '../package-installer.js';

import { CallExpressionDriver } from '../../engine/code-writer/drivers/call-expression.driver.js';
import { DecoratorDriver } from '../../engine/code-writer/drivers/decorator.driver.js';
import { ImportDriver } from '../../engine/code-writer/drivers/import.driver.js';
import { declareBackPackageModule, runGraphqlTypes } from '../package-helpers.js';

export default async function install(ctx: PackageInstallerContext): Promise<void> {
  await ctx.install(['@nestjs/jwt', '@nestjs/passport', 'passport', 'passport-jwt']);

  declareBackPackageModule(ctx, 'OAuthModule', '@app/modules/o-auth/o-auth.module');

  // shared.module: add AuthJwtStrategyRegistryModule.forRoot() to imports and exports
  const sharedModule = ctx.sourceFile('app', 'shared.module.ts');
  ImportDriver.createImportItems(
    sharedModule,
    '@app/modules/o-auth/shared/modules/auth-jwt-strategy-registry.module',
    ['AuthJwtStrategyRegistryModule'],
  );
  DecoratorDriver.addModuleDecoratorProperty(
    sharedModule,
    'SharedModule',
    'Module',
    'imports',
    'AuthJwtStrategyRegistryModule.forRoot()',
  );
  DecoratorDriver.addModuleDecoratorProperty(
    sharedModule,
    'SharedModule',
    'Module',
    'exports',
    'AuthJwtStrategyRegistryModule',
  );
  sharedModule.saveSync();

  // auth.decorator: replace UseGuards argument with AuthorizationGuard
  const authDecorator = ctx.sourceFile('app', 'shared', 'decorators', 'auth.decorator.ts');
  ImportDriver.createImportItems(
    authDecorator,
    '@app/modules/o-auth/shared/guards/authorization.guard',
    ['AuthorizationGuard'],
  );

  const callExpr = CallExpressionDriver.findCallExpression(authDecorator, 'UseGuards');
  if (callExpr) {
    CallExpressionDriver.removeAllArguments(callExpr);
    CallExpressionDriver.addArgument(callExpr, 'AuthorizationGuard');
  }

  authDecorator.saveSync();

  await runGraphqlTypes(ctx);
}
