import type { PackageInstallerContext } from '../package-installer.js';

import { ImportDriver } from '../../engine/code-writer/drivers/import.driver.js';
import {
  addToSharedModule,
  declareBackPackageModule,
  runGraphqlTypes,
} from '../package-helpers.js';

export default async function install(
  ctx: PackageInstallerContext,
): Promise<void> {
  await ctx.install([
    '@nestjs/axios',
    '@nestjs/jwt',
    '@nestjs/passport',
    'axios',
    'jwks-rsa',
    'passport',
    'passport-jwt',
  ]);

  await ctx.install(['@types/passport-jwt'], { dev: true });

  declareBackPackageModule(
    ctx,
    'AuthorizationCodeModule',
    '@api/authorization-code/authorization-code.module.js',
  );

  const sharedModule = ctx.sourceFile('@aurora', 'shared.module.ts');
  ImportDriver.createImportItems(sharedModule, '@nestjs/axios', ['HttpModule']);
  addToSharedModule(sharedModule, 'imports', 'HttpModule');
  addToSharedModule(sharedModule, 'exports', 'HttpModule');
  sharedModule.saveSync();

  await runGraphqlTypes(ctx);
}
