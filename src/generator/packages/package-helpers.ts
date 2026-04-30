/** Shared helpers used by multiple package install scripts. */
import type { SourceFile } from 'ts-morph';

import type { PackageInstallerContext } from './package-installer.js';

import { ArrayDriver } from '../engine/code-writer/drivers/array.driver.js';
import { DecoratorDriver } from '../engine/code-writer/drivers/decorator.driver.js';
import { ImportDriver } from '../engine/code-writer/drivers/import.driver.js';
import { getInitializer } from '../engine/code-writer/helpers.js';

/** Declare a package module in `app.module.ts`: adds the import and registers it in `@Module({ imports })`. */
export function declareBackPackageModule(
  ctx: PackageInstallerContext,
  moduleName: string,
  importPath: string,
): void {
  const appModule = ctx.sourceFile('app.module.ts');

  ImportDriver.createImportItems(appModule, importPath, [moduleName]);
  DecoratorDriver.addModuleDecoratorProperty(
    appModule,
    'AppModule',
    'Module',
    'imports',
    moduleName,
  );

  appModule.saveSync();
}

/** Add `ScheduleModule.forRoot()` to `app.module.ts` imports if not already present. */
export function addScheduleModule(ctx: PackageInstallerContext): void {
  const appModule = ctx.sourceFile('app.module.ts');

  ImportDriver.createImportItems(appModule, '@nestjs/schedule', [
    'ScheduleModule',
  ]);
  DecoratorDriver.addModuleDecoratorProperty(
    appModule,
    'AppModule',
    'Module',
    'imports',
    'ScheduleModule.forRoot()',
  );

  appModule.saveSync();
}

/** Regenerate GraphQL type definitions via `npx ts-node generate-typings`. */
export async function runGraphqlTypes(
  ctx: PackageInstallerContext,
): Promise<void> {
  await ctx.exec('npx', ['ts-node', 'generate-typings']);
}

/** Add an import and an element to a decorator-array property in `shared.module.ts`. */
export function addToSharedModule(
  sourceFile: SourceFile,
  propertyName: string,
  itemText: string,
  importPath?: string,
  importNames?: string[],
): void {
  if (importPath && importNames) {
    ImportDriver.createImportItems(sourceFile, importPath, importNames);
  }

  DecoratorDriver.addModuleDecoratorProperty(
    sourceFile,
    'SharedModule',
    'Module',
    propertyName,
    itemText,
  );
}

/** Change the `useClass` of a provider inside a decorator-array property. */
export function changeSharedModuleAdapter(
  sourceFile: SourceFile,
  propertyName: string,
  provide: string,
  adapter: string,
  importPath: string,
  importNames: string[],
): void {
  ImportDriver.createImportItems(sourceFile, importPath, importNames);
  DecoratorDriver.changeModuleDecoratorPropertyAdapter(
    sourceFile,
    'SharedModule',
    'Module',
    propertyName,
    provide,
    adapter,
  );
}

/** Add a `{ provide, useClass }` provider to a decorator array, registering imports first. */
export function addProviderToModule(
  sourceFile: SourceFile,
  moduleName: string,
  decoratorName: string,
  propertyName: string,
  provide: string,
  useClass: string,
  importPath: string,
  importNames: string[],
): void {
  ImportDriver.createImportItems(sourceFile, importPath, importNames);

  const args = DecoratorDriver.getClassDecoratorArguments(
    sourceFile,
    moduleName,
    decoratorName,
  );
  const prop = args.getProperty(propertyName) as import('ts-morph').PropertyAssignment | undefined;

  if (!prop) return;

  const array = getInitializer(prop) as import('ts-morph').ArrayLiteralExpression | undefined;
  if (!array) return;

  const text = `\n{\n  provide : ${provide},\n  useClass: ${useClass},\n}`;
  ArrayDriver.addArrayItem(sourceFile, text, array);
}
