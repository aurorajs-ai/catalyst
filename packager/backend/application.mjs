/**
 * Publish backend application template to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node packager/backend/application.mjs
 */
import fse from 'fs-extra';
import globby from 'globby';
import fs from 'node:fs';
import * as codeWriter from '../lib/code-writer.mjs';
import { ImportDriver } from '../lib/import-driver.mjs';
import { cleanPublish, cleanSourceDirectory } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/backend/application';

// ── Reusable functions ──────────────────────────────────────
async function copyApplication() {
  const files = await globby(
    [
      '**/*',
      '.claude/**',
      '.gitignore',
      '!dist/**',
      '!logs/**',
      '!nest-cli.json',
      '!node_modules/**',
      '!package-lock.json',
      '!postman/**',
      '!public/**',
      '!src/@api/**',
      '!src/@app/**',
      '!src/assets/**',
      '!.sops.yaml',
      '!test/acceptance/**',
    ],
    { cwd: 'backend', dot: true },
  );

  for (const file of files) {
    await fse.copy(`backend/${file}`, `${PUBLISH}/backend/${file}`);
  }
  console.log(`✓ Copied ${files.length} application files`);
}

function createDirectories() {
  fs.mkdirSync(`${PUBLISH}/backend/src/@api`, { recursive: true });
  fs.openSync(`${PUBLISH}/backend/src/@api/.gitkeep`, 'w');
  fs.mkdirSync(`${PUBLISH}/backend/src/@app`, { recursive: true });
  fs.openSync(`${PUBLISH}/backend/src/@app/.gitkeep`, 'w');
  console.log('✓ Created @api and @app placeholder directories');
}

async function editPackageJson() {
  const pkg = await fse.readJson('backend/package.json');

  pkg.dependencies['@aurorajs.dev/core-back'] = '^1.0.10';
  pkg.dependencies['@aurorajs.dev/core-common'] = '^1.0.19';

  // remove auth-related dependencies
  delete pkg.dependencies['@nestjs/jwt'];
  delete pkg.dependencies['@nestjs/passport'];
  delete pkg.dependencies['jwks-rsa'];
  delete pkg.dependencies['passport'];
  delete pkg.dependencies['passport-jwt'];

  // Remove auth-related devDependencies
  delete pkg.devDependencies['@types/passport-jwt'];

  await fse.writeJson(`${PUBLISH}/backend/package.json`, pkg, { spaces: 2 });
  console.log('✓ Edited package.json');
}

async function editNestCli() {
  const nestCli = await fse.readJson('backend/nest-cli.json');
  await fse.writeJson(`${PUBLISH}/backend/nest-cli.json`, nestCli, { spaces: 2 });
  console.log('✓ Edited nest-cli.json');
}

function cleanAppModule() {
  const project = codeWriter.createProject([PUBLISH, 'backend', 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'backend',
    'src',
    'app.module.ts',
  ]);

  // remove AuthorizationCodeModule
  codeWriter.removeImport(sourceFile, '@api/authorization-code/authorization-code.module');
  codeWriter.removeDecoratorProperty(
    sourceFile,
    'AppModule',
    'Module',
    'imports',
    'AuthorizationCodeModule',
  );

  // remove IamModule
  codeWriter.removeImport(sourceFile, '@api/iam/iam.module');
  codeWriter.removeDecoratorProperty(sourceFile, 'AppModule', 'Module', 'imports', 'IamModule');

  // Currently no modules to remove in catalyst — placeholder for future use
  sourceFile.saveSync();
  console.log('✓ Cleaned app.module.ts');
}

function cleanSharedModule() {
  const project = codeWriter.createProject([PUBLISH, 'backend', 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'backend',
    'src',
    '@aurora',
    'shared.module.ts',
  ]);

  // Remove HttpModule
  codeWriter.removeImport(sourceFile, '@nestjs/axios');
  codeWriter.removeDecoratorProperty(sourceFile, 'SharedModule', 'Module', 'imports', 'HttpModule');
  codeWriter.removeDecoratorProperty(sourceFile, 'SharedModule', 'Module', 'exports', 'HttpModule');

  // Disable auditing runner
  ImportDriver.createImportItems(sourceFile, '@aurorajs.dev/core-back', [
    'AuditingRunnerDisabledImplementationService',
  ]);
  codeWriter.changeDecoratorPropertyAdapter(
    sourceFile,
    'SharedModule',
    'providers',
    'AuditingRunner',
    'AuditingRunnerDisabledImplementationService',
  );

  // Replace DB lang services with JSON-based ones
  codeWriter.removeImport(sourceFile, '@api/common/shared');
  ImportDriver.createImportItems(sourceFile, './modules', [
    'CoreGetFallbackLangFromJsonService',
    'CoreGetLangsFromJsonService',
  ]);
  codeWriter.changeDecoratorPropertyAdapter(
    sourceFile,
    'SharedModule',
    'providers',
    'CoreGetLangsService',
    'CoreGetLangsFromJsonService',
  );
  codeWriter.changeDecoratorPropertyAdapter(
    sourceFile,
    'SharedModule',
    'providers',
    'CoreGetFallbackLangService',
    'CoreGetFallbackLangFromJsonService',
  );

  sourceFile.saveSync();
  console.log('✓ Cleaned shared.module.ts');
}

function cleanAuthGuard() {
  const project = codeWriter.createProject([PUBLISH, 'backend', 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'backend',
    'src',
    '@aurora',
    'decorators',
    'auth.decorator.ts',
  ]);

  ImportDriver.createImportItems(sourceFile, '@aurorajs.dev/core-back', [
    'AuthenticationDisabledAdapterGuard',
    'AuthorizationDisabledAdapterGuard',
  ]);

  codeWriter.removeImport(sourceFile, '@app/authorization-code');
  codeWriter.removeCallExpressionArgument(sourceFile, 'UseGuards', 'AuthenticationJwtGuard');
  codeWriter.removeCallExpressionArgument(sourceFile, 'UseGuards', 'AuthorizationPermissionsGuard');
  codeWriter.addCallExpressionArgument(
    sourceFile,
    'UseGuards',
    'AuthenticationDisabledAdapterGuard',
  );
  codeWriter.addCallExpressionArgument(
    sourceFile,
    'UseGuards',
    'AuthorizationDisabledAdapterGuard',
  );

  sourceFile.saveSync();
  console.log('✓ Cleaned auth.decorator.ts');
}

async function copyToCLI() {
  fs.rmSync(CLI_DEST, { recursive: true, force: true });
  await fse.copy(`${PUBLISH}/backend`, CLI_DEST);
  console.log(`✓ Copied to ${CLI_DEST}`);
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyApplication();
createDirectories();
await editPackageJson();
await editNestCli();
cleanAppModule();
cleanSharedModule();
cleanAuthGuard();
await copyToCLI();
cleanPublish(PUBLISH);

console.log('\n🏁 Backend application published successfully');
