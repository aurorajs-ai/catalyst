/**
 * Publish the mobile application template to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/mobile/application.mjs
 *
 * The template is copied over the base scaffold by `catalyst new --mobile`. It is the `mobile/`
 * workspace of this repository without its example process, its generated GraphQL types and its
 * build output, and with the identity of the application (identifier and name) written as tokens
 * the CLI replaces per project.
 */
import fg from 'fast-glob';
import fse from 'fs-extra';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CORE_FRONT_VERSION, cleanPublish, cleanSourceDirectory, copyToCLI, mirrorPath } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/mobile/application';

// ── Identity ────────────────────────────────────────────────

export const FRAMEWORK_APP_ID = 'dev.aurorajs.mobile';
export const FRAMEWORK_APP_NAME = 'Aurora Mobile';
export const MOBILE_APP_ID_TOKEN = '__MOBILE_APP_ID__';
export const MOBILE_APP_NAME_TOKEN = '__MOBILE_APP_NAME__';

const ID = { from: FRAMEWORK_APP_ID, to: MOBILE_APP_ID_TOKEN };
const NAME = { from: FRAMEWORK_APP_NAME, to: MOBILE_APP_NAME_TOKEN };

/**
 * The files that hold the identity of the application, and what to write in them. The CLI replaces
 * the tokens in exactly these files, escaping the name for the type of each one (TypeScript, XML,
 * Android string resource, HTML, Markdown), so this list is the contract between both halves.
 *
 * `count` is the exact number of occurrences expected; without it, one or more. Only
 * `applicationId` becomes the identifier on Android: the `namespace` and the Java package keep the
 * framework value, because Android keeps both apart on purpose and no directory is renamed.
 */
export const IDENTITY_FILES = [
  { file: 'capacitor.config.ts', replacements: [ID, NAME] },
  {
    file: 'android/app/build.gradle',
    replacements: [
      {
        from: `applicationId "${FRAMEWORK_APP_ID}"`,
        to: `applicationId "${MOBILE_APP_ID_TOKEN}"`,
        count: 1,
      },
    ],
  },
  { file: 'android/app/src/main/res/values/strings.xml', replacements: [ID, NAME] },
  {
    file: 'ios/App/App.xcodeproj/project.pbxproj',
    replacements: [{ ...ID, count: 2 }],
  },
  { file: 'ios/App/App/Info.plist', replacements: [{ ...NAME, count: 2 }] },
  { file: 'src/index.html', replacements: [{ ...NAME, count: 1 }] },
  { file: 'README.md', replacements: [ID, NAME] },
];

/** Where the framework identifier stays after the tokens are written (design D4). */
const FRAMEWORK_ID_ALLOWED = {
  'android/app/build.gradle': /^\s*namespace = "dev\.aurorajs\.mobile"\n/m,
  'android/app/src/main/java/dev/aurorajs/mobile/MainActivity.java': /^package dev\.aurorajs\.mobile;\n/m,
};

// ── Copy ────────────────────────────────────────────────────

/**
 * What a developer may have in `mobile/` that git ignores, plus what the template must not carry.
 * Mirrors the nested `.gitignore` files (`mobile/`, `android/`, `android/app/`, `ios/`,
 * `ios/App/CapApp-SPM/`): the drift check runs on a clean checkout, a local run does not.
 */
const IGNORED = [
  '**/node_modules/**',
  '**/.DS_Store',
  'dist/**',
  '.angular/**',
  'out-tsc/**',
  'coverage/**',
  // The example process and its tests; the project registers its own in `project-processes.ts`.
  'src/app/processes/operator/**',
  // Generated in the project from its own backend, as in the frontend: shipping this repository's
  // would carry types of bounded contexts the project does not have.
  'src/app/aurora.types.ts',
  // Android: build output, and what `cap sync` copies in or writes.
  'android/.gradle/**',
  'android/build/**',
  'android/app/build/**',
  'android/local.properties',
  'android/capacitor-cordova-android-plugins/**',
  'android/app/src/main/assets/public/**',
  'android/app/src/main/assets/capacitor.config.json',
  'android/app/src/main/assets/capacitor.plugins.json',
  'android/app/src/main/res/xml/config.xml',
  // iOS: the same.
  'ios/App/Pods/**',
  'ios/App/build/**',
  'ios/App/output/**',
  'ios/App/App/public/**',
  'ios/App/App/capacitor.config.json',
  'ios/App/App/config.xml',
  'ios/capacitor-cordova-ios-plugins/**',
  '**/DerivedData/**',
  '**/xcuserdata/**',
  '**/xcshareddata/swiftpm/**',
  'ios/App/CapApp-SPM/.build/**',
  'ios/App/CapApp-SPM/Packages/**',
  'ios/App/CapApp-SPM/Package.resolved',
  // A symlink into `node_modules` that `cap sync` recreates: fast-glob follows it and would add
  // every dependency file, and the CLI cannot copy a link left dangling.
  'ios/App/CapApp-SPM/symlinks/**',
];

async function copyApplication(sourceDir, publishDir) {
  const files = await fg('**/*', {
    cwd: sourceDir,
    dot: true,
    followSymbolicLinks: false,
    ignore: IGNORED,
  });

  for (const file of files) {
    await fse.copy(path.join(sourceDir, file), path.join(publishDir, mirrorPath(file)));
  }
  console.log(`✓ Copied ${files.length} mobile application files`);
}

// ── Edits ───────────────────────────────────────────────────

const readText = (publishDir, relative) => fs.readFileSync(path.join(publishDir, relative), 'utf8');
const writeText = (publishDir, relative, content) =>
  fs.writeFileSync(path.join(publishDir, relative), content, 'utf8');

function fail(relative, element, detail) {
  throw new Error(`Packager regression: "${relative}" ${detail} "${element}". Fix the mobile step before publishing.`);
}

async function editPackageJson(publishDir) {
  const packagePath = path.join(publishDir, 'package.json');
  const pkg = await fse.readJson(packagePath);

  // `workspace:*` links the framework package of this repository; a project installs the published one.
  if (pkg.dependencies['@aurorajs.dev/core-front'] !== 'workspace:*') {
    fail('package.json', '@aurorajs.dev/core-front', 'does not declare the workspace link to');
  }
  pkg.dependencies['@aurorajs.dev/core-front'] = CORE_FRONT_VERSION;

  await fse.writeJson(packagePath, pkg, { spaces: 2 });
  console.log('✓ Edited package.json');
}

/**
 * The shell reads three exports from this file and never names a process, so the project registers
 * its own here. Written empty, not edited out of the example's, so nothing of the example remains.
 */
const EMPTY_PROJECT_PROCESSES = `import { Provider } from '@angular/core';
import { Routes } from '@angular/router';
import { ProcessDescriptor } from '@aurora/modules/processes';

/**
 * The one file that names the processes of this application: \`app.config.ts\` and \`app.routes.ts\`
 * read these three exports and never import a process. To register one, add its descriptor, its
 * route under the session guard (\`canActivate: [processGuard(descriptor)]\`) and the binding of its
 * API port to its adapter.
 */

/** Feeds the menu and the guards. */
export const projectProcesses: readonly ProcessDescriptor[] = [];

/** Mounted under the parent route that holds the session guard. */
export const projectRoutes: Routes = [];

/** Binds the API port of each process to its adapter. */
export const projectProviders: Provider[] = [];
`;

function writeEmptyProjectProcesses(publishDir) {
  const relative = 'src/app/processes/project-processes.ts';
  if (!fs.existsSync(path.join(publishDir, relative))) {
    fail(relative, 'projectProcesses', 'is missing, so there is nothing to empty:');
  }
  writeText(publishDir, relative, EMPTY_PROJECT_PROCESSES);
  console.log('✓ Wrote the empty project-processes.ts');
}

/** The example process owns these translation blocks; the shell needs neither. */
const EXAMPLE_TRANSLATION_BLOCKS = ['fixture', 'automation'];

function removeExampleTranslations(publishDir) {
  for (const lang of ['en', 'es']) {
    const relative = `src/i18n/${lang}.json`;
    const catalog = JSON.parse(readText(publishDir, relative));
    for (const block of EXAMPLE_TRANSLATION_BLOCKS) {
      if (!(block in catalog)) fail(relative, block, 'has no translation block');
      delete catalog[block];
    }
    writeText(publishDir, relative, `${JSON.stringify(catalog, null, 2)}\n`);
  }
  console.log('✓ Removed the fixture and automation translations');
}

/**
 * Both environments sign in with the OAuth application the `identity` package seeds (`aurora`),
 * whose redirect the backend matches ignoring the port of a loopback address (design D7).
 */
function setSeededApplicationCode(publishDir) {
  for (const relative of ['src/environments/environment.ts', 'src/environments/environment.local.ts']) {
    const source = readText(publishDir, relative);
    const framework = "applicationCode: 'aurora-mobile',";
    if (!source.includes(framework)) fail(relative, framework, 'does not declare');
    writeText(publishDir, relative, source.replace(framework, "applicationCode: 'aurora',"));
  }
  console.log("✓ Set applicationCode to 'aurora'");
}

/**
 * The backend of a new project listens on 8080, and the frontend step writes that address in the web
 * environments. This repository runs on 9080.
 */
function setBackendPort(publishDir) {
  const relative = 'angular.json';
  const source = readText(publishDir, relative);
  const framework = '"AURORA_BACKEND_PORT": "9080"';
  if (!source.includes(framework)) fail(relative, framework, 'does not declare');
  writeText(publishDir, relative, source.replace(framework, '"AURORA_BACKEND_PORT": "8080"'));
  console.log('✓ Set the local backend port to 8080');
}

function writeIdentityTokens(publishDir) {
  for (const { file, replacements } of IDENTITY_FILES) {
    if (!fs.existsSync(path.join(publishDir, file))) {
      fail(file, 'the file', 'is declared in IDENTITY_FILES but missing:');
    }
    let source = readText(publishDir, file);
    for (const { from, to, count } of replacements) {
      const found = source.split(from).length - 1;
      if (found === 0 || (count !== undefined && found !== count)) {
        fail(file, from, `holds ${found} occurrence(s) of the framework value instead of ${count ?? 'at least one'}:`);
      }
      source = source.split(from).join(to);
    }
    writeText(publishDir, file, source);
  }
  console.log(`✓ Wrote the identity tokens in ${IDENTITY_FILES.length} files`);
}

// ── Post-clean assertions ───────────────────────────────────

/** What the example process leaves behind if a copy or an edit missed it. */
const EXAMPLE_PROCESS_REFERENCE = /item-?resolution|statefulItem|stateMachine|item you resolve|\bautomation\b|['"`]fixture\b/i;

/** Every file of the tree that is text, which is all of them except fonts, images and the Gradle jar. */
function* textFiles(publishDir) {
  for (const file of fg.sync('**/*', { cwd: publishDir, dot: true, followSymbolicLinks: false })) {
    const buffer = fs.readFileSync(path.join(publishDir, file));
    if (!buffer.includes(0)) yield { file, text: buffer.toString('utf8') };
  }
}

function assertCleanApplication(publishDir) {
  for (const entry of fg.sync('**/*', { cwd: publishDir, dot: true, followSymbolicLinks: false, onlyFiles: false })) {
    if (fs.lstatSync(path.join(publishDir, entry)).isSymbolicLink()) {
      fail(entry, 'symlink', 'is a symbolic link; the template holds none:');
    }
  }

  for (const { file, text } of textFiles(publishDir)) {
    const example = text.match(EXAMPLE_PROCESS_REFERENCE);
    if (example) fail(file, example[0], 'still references the example process:');

    const allowed = FRAMEWORK_ID_ALLOWED[file];
    const withoutAllowed = allowed ? text.replace(allowed, '') : text;
    for (const value of [FRAMEWORK_APP_ID, FRAMEWORK_APP_NAME]) {
      if (withoutAllowed.includes(value)) {
        fail(file, value, 'still holds the framework identity; declare it in IDENTITY_FILES:');
      }
    }
  }
  console.log('✓ Verified: no example process, no symlink, no framework identity left');
}

// ── Pipeline ────────────────────────────────────────────────

/**
 * Builds the template tree.
 *
 * @param {{ sourceDir?: string, publishDir?: string }} [options] Source and target folders.
 */
export async function buildMobileApplication({ sourceDir = 'mobile', publishDir = PUBLISH } = {}) {
  await copyApplication(sourceDir, publishDir);
  await editPackageJson(publishDir);
  writeEmptyProjectProcesses(publishDir);
  removeExampleTranslations(publishDir);
  setSeededApplicationCode(publishDir);
  setBackendPort(publishDir);
  writeIdentityTokens(publishDir);
  assertCleanApplication(publishDir);
}

// Only when invoked directly: importing this file (the spec next to it does) must not publish.
const invokedDirectly =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  cleanSourceDirectory();
  await buildMobileApplication();
  await copyToCLI(PUBLISH, CLI_DEST);
  cleanPublish(PUBLISH);

  console.log('\n🏁 Mobile application published successfully');
}
