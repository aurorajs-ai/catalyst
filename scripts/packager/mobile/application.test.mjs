/**
 * Spec for the mobile application template the packager publishes into
 * `packages/cli/src/templates/mobile/application`.
 *
 * Drives `buildMobileApplication` over the REAL `mobile/` tree, like `monorepo.test.mjs` does for
 * the root files: a fabricated tree would only prove the transforms work on input someone invented.
 * The exclusion and the abort tests work on a temporary copy of it.
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import fg from 'fast-glob';
import fse from 'fs-extra';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { before, describe, it } from 'node:test';
import { CORE_FRONT_VERSION } from '../lib/index.mjs';
import {
  buildMobileApplication,
  FRAMEWORK_APP_ID,
  FRAMEWORK_APP_NAME,
  IDENTITY_FILES,
  MOBILE_APP_ID_TOKEN,
  MOBILE_APP_NAME_TOKEN,
} from './application.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const MOBILE_SOURCE = path.join(REPO_ROOT, 'mobile');

// The editors write their progress to the console; under `node --test` with several files in
// parallel that output reaches the runner's IPC channel and breaks it (see monorepo.test.mjs).
console.log = () => {};

const tempDir = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));
const read = (root, relative) => fs.readFileSync(path.join(root, relative), 'utf8');

/** A copy of the real `mobile/` without its dependencies, which a test may then dirty or break. */
async function copyOfMobile() {
  const copy = tempDir('packager-mobile-source-');
  await fse.copy(MOBILE_SOURCE, copy, {
    filter: (source) => !/(^|\/)(node_modules|dist|\.angular)(\/|$)|CapApp-SPM\/symlinks/.test(source),
  });
  // The committed symlink: it points into `node_modules`, which `cap sync` recreates
  fs.mkdirSync(path.join(copy, 'ios/App/CapApp-SPM/symlinks'), { recursive: true });
  fs.symlinkSync(
    '../../../../node_modules/@capacitor/ios',
    path.join(copy, 'ios/App/CapApp-SPM/symlinks/capacitor-ios'),
  );
  return copy;
}

const publishedFiles = (root) => fg.sync('**/*', { cwd: root, dot: true, followSymbolicLinks: false });

describe('the mobile application template', () => {
  let published;

  before(async () => {
    published = tempDir('packager-mobile-publish-');
    await buildMobileApplication({ sourceDir: MOBILE_SOURCE, publishDir: published });
  });

  it('holds no example process, no GraphQL types and no test of either', () => {
    const files = publishedFiles(published);

    assert.deepEqual(files.filter((file) => file.startsWith('src/app/processes/operator')), []);
    assert.equal(files.includes('src/app/aurora.types.ts'), false);
    assert.equal(files.includes('src/app/processes/project-processes.ts'), true);
  });

  it('names neither the fixture nor the automation bounded context anywhere', () => {
    const offenders = [];
    for (const file of publishedFiles(published)) {
      const buffer = fs.readFileSync(path.join(published, file));
      if (buffer.includes(0)) continue; // binary
      const text = buffer.toString('utf8');
      if (/item-?resolution|statefulItem|stateMachine|item you resolve|\bautomation\b|['"`]fixture\b/i.test(text)) offenders.push(file);
    }

    assert.deepEqual(offenders, []);
  });

  it('removes the fixture and automation translations and keeps both catalogs in step', () => {
    const en = JSON.parse(read(published, 'src/i18n/en.json'));
    const es = JSON.parse(read(published, 'src/i18n/es.json'));

    for (const catalog of [en, es]) {
      assert.equal('fixture' in catalog, false);
      assert.equal('automation' in catalog, false);
      assert.ok(catalog.processes.NoneTitle, 'the "no process" explanation must stay');
    }
    assert.deepEqual(Object.keys(en), Object.keys(es));
  });

  it('registers no process in project-processes.ts, and keeps the three exports the shell reads', () => {
    const source = read(published, 'src/app/processes/project-processes.ts');

    assert.match(source, /export const projectProcesses: readonly ProcessDescriptor\[\] = \[\];/);
    assert.match(source, /export const projectRoutes: Routes = \[\];/);
    assert.match(source, /export const projectProviders: Provider\[\] = \[\];/);
  });

  it('holds no symlink', () => {
    const symlinks = fg
      .sync('**/*', { cwd: published, dot: true, followSymbolicLinks: false, onlyFiles: false })
      .filter((file) => fs.lstatSync(path.join(published, file)).isSymbolicLink());

    assert.deepEqual(symlinks, []);
  });

  it('declares @aurorajs.dev/core-front at the version the frontend template declares', () => {
    const mobile = JSON.parse(read(published, 'package.json'));
    const frontend = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, 'packages/cli/src/templates/frontend/application/package.json'),
        'utf8',
      ),
    );

    assert.equal(mobile.dependencies['@aurorajs.dev/core-front'], CORE_FRONT_VERSION);
    assert.equal(
      mobile.dependencies['@aurorajs.dev/core-front'],
      frontend.dependencies['@aurorajs.dev/core-front'],
    );
  });

  it('signs in with the OAuth application that the identity package seeds', () => {
    for (const file of ['src/environments/environment.ts', 'src/environments/environment.local.ts']) {
      assert.match(read(published, file), /applicationCode: 'aurora',/, file);
    }
  });

  it('calls the local backend on the port the web application of the same project calls', () => {
    const web = fs.readFileSync(
      path.join(REPO_ROOT, 'packages/cli/src/templates/frontend/application/src/environments/environment.local.ts'),
      'utf8',
    );
    const webBackendPort = web.match(/rest: 'http:\/\/localhost:(\d+)\/api'/)?.[1];
    const local = JSON.parse(read(published, 'angular.json')).projects.mobile.architect.build.configurations.local;

    assert.ok(webBackendPort, 'the web template declares its local backend');
    assert.equal(JSON.parse(`${local.define.AURORA_BACKEND_PORT}`), Number(webBackendPort));
  });

  it('stores the dotfiles of every depth undotted, as the other templates do', () => {
    const files = publishedFiles(published);

    for (const directory of ['', 'android/', 'android/app/', 'ios/', 'ios/App/CapApp-SPM/']) {
      assert.ok(files.includes(`${directory}gitignore`), `${directory}gitignore is missing`);
      assert.equal(files.includes(`${directory}.gitignore`), false, `${directory}.gitignore must not ship`);
    }
    assert.ok(files.includes('.editorconfig'), 'only the declared dotfiles are renamed');
  });

  it('keeps the executable bit of the Gradle wrapper', () => {
    assert.ok(fs.statSync(path.join(published, 'android/gradlew')).mode & 0o111);
  });
});

describe('the identity of the mobile application', () => {
  let published;

  before(async () => {
    published = tempDir('packager-mobile-identity-');
    await buildMobileApplication({ sourceDir: MOBILE_SOURCE, publishDir: published });
  });

  it('declares the files the CLI must rewrite: the Android and iOS projects, the web shell and the docs', () => {
    assert.deepEqual(
      IDENTITY_FILES.map(({ file }) => file).sort(),
      [
        'README.md',
        'android/app/build.gradle',
        'android/app/src/main/res/values/strings.xml',
        'capacitor.config.ts',
        'ios/App/App.xcodeproj/project.pbxproj',
        'ios/App/App/Info.plist',
        'src/index.html',
      ].sort(),
    );
  });

  for (const { file, replacements } of IDENTITY_FILES) {
    it(`${file} holds the tokens it declares and none of the framework values`, () => {
      const source = read(published, file);

      for (const { to } of replacements) assert.ok(source.includes(to), `${file} lacks ${to}`);
      // The Android namespace is the one place the framework identifier stays (see design D4)
      const withoutNamespace = source.replace(/^\s*namespace = "dev\.aurorajs\.mobile"\n/m, '');
      assert.equal(withoutNamespace.includes(FRAMEWORK_APP_ID), false, `${file} still holds the id`);
      assert.equal(withoutNamespace.includes(FRAMEWORK_APP_NAME), false, `${file} still holds the name`);
    });
  }

  it('turns the Android application id into a token and keeps the namespace and the Java package', () => {
    const gradle = read(published, 'android/app/build.gradle');

    assert.match(gradle, /namespace = "dev\.aurorajs\.mobile"/);
    assert.match(gradle, new RegExp(`applicationId "${MOBILE_APP_ID_TOKEN}"`));
    assert.ok(
      fs.existsSync(path.join(published, 'android/app/src/main/java/dev/aurorajs/mobile/MainActivity.java')),
    );
  });

  it('puts the identifier on both iOS build configurations', () => {
    const project = read(published, 'ios/App/App.xcodeproj/project.pbxproj');

    assert.equal(project.split(`PRODUCT_BUNDLE_IDENTIFIER = ${MOBILE_APP_ID_TOKEN};`).length - 1, 2);
  });

  it('names the application on the device through the name token', () => {
    // iOS shows CFBundleDisplayName under the icon and CFBundleName in the sign-in consent
    const plist = read(published, 'ios/App/App/Info.plist');
    for (const key of ['CFBundleDisplayName', 'CFBundleName']) {
      assert.match(plist, new RegExp(`<key>${key}</key>\\s*<string>${MOBILE_APP_NAME_TOKEN}</string>`));
    }
    const strings = read(published, 'android/app/src/main/res/values/strings.xml');
    assert.match(strings, new RegExp(`"app_name">${MOBILE_APP_NAME_TOKEN}<`));
    assert.match(strings, new RegExp(`"title_activity_main">${MOBILE_APP_NAME_TOKEN}<`));
  });
});

describe('what the mobile step leaves out of the template', () => {
  it('skips the build output a developer may have locally, and the symlink to node_modules', async () => {
    const source = await copyOfMobile();
    const junk = [
      'node_modules/left-pad/index.js',
      'dist/mobile/browser/main.js',
      '.angular/cache/x.json',
      'out-tsc/spec/x.js',
      'android/.gradle/8.0/x.bin',
      'android/build/x.txt',
      'android/app/build/outputs/apk/debug/app-debug.apk',
      'android/app/src/main/assets/public/index.html',
      'android/app/src/main/assets/capacitor.config.json',
      'android/app/src/main/assets/capacitor.plugins.json',
      'android/app/src/main/res/xml/config.xml',
      'android/local.properties',
      'ios/App/Pods/Pods.xcodeproj/x',
      'ios/App/App/public/index.html',
      'ios/App/App/capacitor.config.json',
      'ios/App/App/config.xml',
      'ios/App/build/x',
      'ios/DerivedData/x',
      'ios/App/App.xcodeproj/xcuserdata/me.xcuserdatad/x',
      'ios/App/App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved',
      'ios/App/CapApp-SPM/.build/x',
      'ios/App/CapApp-SPM/Package.resolved',
      'src/.DS_Store',
    ];
    for (const file of junk) {
      fs.mkdirSync(path.dirname(path.join(source, file)), { recursive: true });
      fs.writeFileSync(path.join(source, file), 'x');
    }
    const published = tempDir('packager-mobile-junk-');

    await buildMobileApplication({ sourceDir: source, publishDir: published });

    const files = publishedFiles(published);
    for (const file of junk) assert.equal(files.includes(file), false, `${file} must not ship`);
    assert.equal(files.some((file) => file.includes('symlinks/')), false);
    // The files that look like the junk above but are source stay
    assert.ok(files.includes('android/app/src/main/res/xml/file_paths.xml'));
    assert.ok(files.includes('android/gradle/wrapper/gradle-wrapper.jar'));
  });
});

describe('the mobile step aborts naming the file and the element when it finds nothing to change', () => {
  const abortsWhen = async (description, relative, change, expected) => {
    it(description, async () => {
      const source = await copyOfMobile();
      const file = path.join(source, relative);
      fs.writeFileSync(file, change(fs.readFileSync(file, 'utf8')));

      await assert.rejects(
        buildMobileApplication({ sourceDir: source, publishDir: tempDir('packager-mobile-abort-') }),
        (error) => expected.every((fragment) => error.message.includes(fragment)),
      );
    });
  };

  abortsWhen(
    'a declared identity file that no longer holds the framework name',
    'src/index.html',
    (content) => content.replace('Aurora Mobile', 'Something else'),
    ['src/index.html', 'Aurora Mobile'],
  );
  abortsWhen(
    'the Android application id line is gone',
    'android/app/build.gradle',
    (content) => content.replace(/^\s*applicationId .*\n/m, ''),
    ['android/app/build.gradle', 'applicationId'],
  );
  abortsWhen(
    'the automation block is gone from a translation catalog',
    'src/i18n/es.json',
    (content) => {
      const catalog = JSON.parse(content);
      delete catalog.automation;
      return JSON.stringify(catalog, null, 2);
    },
    ['src/i18n/es.json', 'automation'],
  );
  abortsWhen(
    'an environment no longer declares the framework application code',
    'src/environments/environment.local.ts',
    (content) => content.replace("'aurora-mobile'", "'other'"),
    ['src/environments/environment.local.ts', 'aurora-mobile'],
  );
  abortsWhen(
    'the core-front dependency is not the workspace link the step replaces',
    'package.json',
    (content) => content.replace('"workspace:*"', '"^1.0.0"'),
    ['package.json', '@aurorajs.dev/core-front'],
  );
  abortsWhen(
    'a reference to the example process survives in a shipped file',
    'src/app/app.config.ts',
    (content) => `${content}\n// see processes/operator/item-resolution\n`,
    ['src/app/app.config.ts', 'item-resolution'],
  );
});
