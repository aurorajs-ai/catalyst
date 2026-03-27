/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require('node:fs');
const cp = require('node:child_process');
const fse = require('fs-extra');
const { src, dest, series } = require('gulp');
const jeditor = require('gulp-json-editor');
const codeWriter = require('../helpers/code-writer');
const ImportDriver = require('../helpers/drivers/import.driver').ImportDriver;

function cleanSourceDirectory(cb) {
  cp.exec('find . -name ".DS_Store" -delete', () => cb());
}

/**
 * Copy application files to publish folder
 */
function copyApplication() {
  // by default don't copy hidden files
  return src(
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
      '!test/acceptance/**',
    ],
    { cwd: 'backend-lite', base: '.' },
  ).pipe(dest('publish/'));
}

async function createDirectories() {
  fs.mkdirSync('publish/backend-lite/src/@api');
  fs.openSync('publish/backend-lite/src/@api/.gitkeep', 'w');
  fs.mkdirSync('publish/backend-lite/src/@app');
  fs.openSync('publish/backend-lite/src/@app/.gitkeep', 'w');
}

/**
 * Clean dependencies that will not used in application
 */
function editPackageJson() {
  return src(['backend-lite/package.json'], { base: '.' })
    .pipe(
      jeditor(function (json) {
        // modify @aurorajs.dev/core-back and @aurorajs.dev/core-common version
        json.dependencies['@aurorajs.dev/core-back'] = '^1.0.10';
        json.dependencies['@aurorajs.dev/core-common'] = '^1.0.19';

        delete json.dependencies['@nestjs/jwt'];
        delete json.dependencies['@nestjs/passport'];
        delete json.dependencies['jwks-rsa'];
        delete json.dependencies['passport'];
        delete json.dependencies['passport-jwt'];

        delete json.devDependencies['@types/passport-jwt'];

        return json;
      }),
    )
    .pipe(dest('publish'));
}

/**
 * Delete nest-cli.json configuration that will not used in application
 */
function editNestCli() {
  return src(['backend-lite/nest-cli.json'], { base: '.' })
    .pipe(
      jeditor(function (json) {
        // modify here nest-cli.json
        // example:
        // delete json['compilerOptions'];

        return json;
      }),
    )
    .pipe(dest('publish'));
}

async function cleanAppModule() {
  const project = codeWriter.createProject([
    'publish',
    'backend-lite',
    'tsconfig.json',
  ]);
  const sourceFile = codeWriter.createSourceFile(project, [
    'publish',
    'backend-lite',
    'src',
    'app.module.ts',
  ]);

  sourceFile.saveSync();
}

async function cleanShareModule() {
  const project = codeWriter.createProject([
    'publish',
    'backend-lite',
    'tsconfig.json',
  ]);
  const sourceFile = codeWriter.createSourceFile(project, [
    'publish',
    'backend-lite',
    'src',
    '@aurora',
    'shared.module.ts',
  ]);

  // remove HttpModule
  codeWriter.removeImport(sourceFile, '@nestjs/axios');
  codeWriter.removeDecoratorProperty(
    sourceFile,
    'SharedModule',
    'Module',
    'imports',
    'HttpModule',
  );
  codeWriter.removeDecoratorProperty(
    sourceFile,
    'SharedModule',
    'Module',
    'exports',
    'HttpModule',
  );

  // disabled auditing runner implementation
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

  // remove CommonGetLangsFromDbService && CommonGetFallbackLangFromDbService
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
}

async function cleanAuthGuard() {
  const project = codeWriter.createProject([
    'publish',
    'backend-lite',
    'tsconfig.json',
  ]);
  const sourceFile = codeWriter.createSourceFile(project, [
    'publish',
    'backend-lite',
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
  codeWriter.removeCallExpressionArgument(
    sourceFile,
    'UseGuards',
    'AuthenticationJwtGuard',
  );
  codeWriter.removeCallExpressionArgument(
    sourceFile,
    'UseGuards',
    'AuthorizationPermissionsGuard',
  );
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
}

function copyToCLI() {
  // remove old cli application files
  fs.rmSync('../aurora-cli/src/templates/backend-lite/application', {
    recursive: true,
    force: true,
  });
  // copy new cli application files
  return fse.copy(
    'publish/backend-lite',
    '../aurora-cli/src/templates/backend-lite/application',
    {
      overwrite: true,
    },
  );
}

async function clean() {
  // remove publish folder
  fs.rmSync('publish', { recursive: true, force: true });
}

exports.publishBackendLite = series(
  cleanSourceDirectory,
  copyApplication,
  createDirectories,
  editPackageJson,
  editNestCli,
  cleanAppModule,
  cleanShareModule,
  cleanAuthGuard,
  copyToCLI,
  clean,
);
