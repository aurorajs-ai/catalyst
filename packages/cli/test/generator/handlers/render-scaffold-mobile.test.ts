/**
 * Tests for the mobile half of `renderScaffold`: the template copied over the base scaffold and the
 * identity (identifier and name) written into the declared files.
 *
 * The fixture trees prove how each file type is escaped; the real-template tests prove the
 * declaration of the CLI matches the template the packager ships.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import { getBaseTemplatesDir } from '../../../src/generator/engine/template-engine.ts';
import { parseProjectLockfile } from '../../../src/generator/domain/project-lockfile.ts';
import {
  MOBILE_APP_ID_TOKEN,
  MOBILE_APP_NAME_TOKEN,
  MOBILE_IDENTITY_FILES,
} from '../../../src/generator/handlers/mobile-scaffold.ts';
import { renderScaffold } from '../../../src/generator/handlers/monorepo.handler.ts';
import { MOBILE_TEMPLATE_FIXTURE, writeTree } from './scaffold-fixtures.ts';

const ID = 'com.aurora.orion';
const TOKENS = `${MOBILE_APP_ID_TOKEN}|${MOBILE_APP_NAME_TOKEN}`;

function files(root: string): string[] {
  return fs
    .readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)))
    .sort();
}

const read = (dest: string, file: string): string => fs.readFileSync(join(dest, file), 'utf8');

describe('renderScaffold with a mobile application', () => {
  let tempDir: string;
  let templates: string;

  const render = (name: string): string => {
    const dest = join(tempDir, `out-${Math.random().toString(36).slice(2)}`);
    renderScaffold(templates, dest, '2.1.0', 'demo', { mobile: { id: ID, name } });

    return dest;
  };
  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-render-mobile-'));
    templates = join(tempDir, 'templates');
    writeTree(templates, {
      'backend/application/src/main.ts': '// back',
      'frontend/application/src/main.ts': '// front',
      'monorepo/package.json': '{"name":"base"}',
      'monorepo/pnpm-workspace.yaml': 'packages: [backend]\n',
      ...MOBILE_TEMPLATE_FIXTURE,
    });
  });

  afterEach(() => {
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('copies the application to mobile/, restores its dotfiles and replaces the shared root files', () => {
    const dest = render('Orion');

    expect(read(dest, 'mobile/src/main.ts')).to.equal('// mobile v1');
    expect(read(dest, 'mobile/.gitignore')).to.equal('dist\n');
    expect(read(dest, 'package.json')).to.equal('{"name":"with-mobile"}');
    expect(read(dest, 'scripts/mobile-dev.ts')).to.equal('// dev');
    expect(read(dest, 'pnpm-workspace.yaml')).to.equal('packages: [backend]\n');
    expect(read(dest, 'backend/src/main.ts')).to.equal('// back');
  });

  it('writes the identity into every declared file and leaves no token behind', () => {
    const dest = render('Orion');

    expect(read(dest, 'mobile/capacitor.config.ts')).to.equal(`appId: '${ID}',\nappName: 'Orion',\n`);
    expect(read(dest, 'mobile/android/app/build.gradle')).to.contain(`applicationId "${ID}"`);
    expect(read(dest, 'mobile/android/app/src/main/res/values/strings.xml')).to.equal(
      `<string name="app_name">Orion</string>\n<string name="package_name">${ID}</string>\n`,
    );
    expect(read(dest, 'mobile/ios/App/App.xcodeproj/project.pbxproj')).to.equal(
      `PRODUCT_BUNDLE_IDENTIFIER = ${ID};\nPRODUCT_BUNDLE_IDENTIFIER = ${ID};\n`,
    );
    expect(read(dest, 'mobile/ios/App/App/Info.plist')).to.equal('<string>Orion</string>\n');
    expect(read(dest, 'mobile/src/index.html')).to.equal('<title>Orion</title>\n');
    expect(read(dest, 'mobile/README.md')).to.equal(`# Orion\n{ "package_name": "${ID}" }\n`);

    for (const file of files(dest)) expect(read(dest, file), file).to.not.match(new RegExp(TOKENS));
  });

  it('keeps the Android namespace of the framework: only the application id is the project identifier', () => {
    expect(read(render('Orion'), 'mobile/android/app/build.gradle')).to.equal(
      `namespace = "dev.aurorajs.mobile"\napplicationId "${ID}"\n`,
    );
  });

  describe('escapes the name for the type of each file', () => {
    it("keeps `L'Atelier & Co` valid and exact in every file", () => {
      const dest = render("L'Atelier & Co");

      expect(read(dest, 'mobile/capacitor.config.ts')).to.contain(String.raw`appName: 'L\'Atelier & Co'`);
      expect(read(dest, 'mobile/android/app/src/main/res/values/strings.xml')).to.contain(
        String.raw`<string name="app_name">L\'Atelier &amp; Co</string>`,
      );
      expect(read(dest, 'mobile/ios/App/App/Info.plist')).to.contain("<string>L'Atelier &amp; Co</string>");
      expect(read(dest, 'mobile/src/index.html')).to.contain('<title>L&#39;Atelier &amp; Co</title>');
      expect(read(dest, 'mobile/README.md')).to.contain("# L'Atelier & Co\n");
    });

    it('treats a name holding replacement patterns, quotes, backslashes and markup as literal text', () => {
      const dest = render(String.raw`@x "q" \ $& $1 <b>`);

      expect(read(dest, 'mobile/capacitor.config.ts')).to.contain(`appName: '@x "q" \\\\ $& $1 <b>'`);
      expect(read(dest, 'mobile/android/app/src/main/res/values/strings.xml')).to.contain(
        String.raw`<string name="app_name">\@x \"q\" \\ $&amp; $1 &lt;b&gt;</string>`,
      );
      expect(read(dest, 'mobile/ios/App/App/Info.plist')).to.contain(String.raw`<string>@x "q" \ $&amp; $1 &lt;b&gt;</string>`);
      expect(read(dest, 'mobile/src/index.html')).to.contain(
        String.raw`<title>@x &quot;q&quot; \ $&amp; $1 &lt;b&gt;</title>`,
      );
      expect(read(dest, 'mobile/README.md')).to.contain('# @x "q" \\\\ $& $1 \\<b\\>\n');
    });

    it('escapes a leading question mark in the Android resource', () => {
      expect(read(render('?Orion'), 'mobile/android/app/src/main/res/values/strings.xml')).to.contain(
        String.raw`<string name="app_name">\?Orion</string>`,
      );
    });
  });

  it('records the mobile application in the lockfile', () => {
    const lockfile = parseProjectLockfile(read(render('Orion'), 'aurora.lock.yaml'));

    expect(lockfile.mobile).to.deep.equal({ id: ID, name: 'Orion' });
  });

  it('renders nothing of mobile without the choice, and the same files as before this option existed', () => {
    const dest = join(tempDir, 'plain');
    renderScaffold(templates, dest, '2.1.0', 'demo');

    expect(files(dest)).to.deep.equal([
      'aurora.lock.yaml',
      'backend/src/main.ts',
      'frontend/src/main.ts',
      'package.json',
      'pnpm-workspace.yaml',
    ]);
    expect(read(dest, 'package.json')).to.equal('{"name":"base"}');
    expect(read(dest, 'aurora.lock.yaml')).to.equal('cliVersion: 2.1.0\npackages: []\n');
  });

  it('fails naming the missing tree when the CLI ships no mobile template', () => {
    fs.rmSync(join(templates, 'mobile'), { force: true, recursive: true });

    expect(() => render('Orion')).to.throw(/Mobile application template not found/);
  });
});

describe('the real mobile template', () => {
  const templates = getBaseTemplatesDir();
  let tempDir: string;
  let dest: string;

  before(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-render-real-mobile-'));
    dest = join(tempDir, 'orion');
    renderScaffold(templates, dest, '2.1.0', 'orion', { mobile: { id: 'com.aurora.orion', name: "L'Atelier & Co" } });
  });

  after(() => {
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('holds a token in every declared identity file, so the declaration cannot drift from the template', () => {
    for (const { file } of MOBILE_IDENTITY_FILES) {
      const content = fs.readFileSync(join(templates, 'mobile', 'application', file), 'utf8');

      expect(content, file).to.match(new RegExp(TOKENS));
    }
  });

  it('renders no token anywhere, in any file of the project', () => {
    for (const file of files(dest)) {
      const content = fs.readFileSync(join(dest, file));

      expect(content.includes(MOBILE_APP_ID_TOKEN), file).to.equal(false);
      expect(content.includes(MOBILE_APP_NAME_TOKEN), file).to.equal(false);
    }
  });

  it('keeps the framework identifier only as the Android namespace and package, and its name nowhere', () => {
    const holders = files(dest).filter((file) => {
      if (file.includes('node_modules')) return false;
      const content = fs.readFileSync(join(dest, file), 'utf8');

      return content.includes('dev.aurorajs.mobile') || content.includes('Aurora Mobile');
    });

    expect(holders.filter((file) => file.startsWith('mobile/'))).to.deep.equal([
      'mobile/android/app/build.gradle',
      'mobile/android/app/src/main/java/dev/aurorajs/mobile/MainActivity.java',
    ]);
    expect(read(dest, 'mobile/android/app/build.gradle')).to.contain('namespace = "dev.aurorajs.mobile"');
    expect(read(dest, 'mobile/android/app/build.gradle')).to.contain('applicationId "com.aurora.orion"');
  });

  it('keeps the executable bit of gradlew', () => {
    const { mode } = fs.statSync(join(dest, 'mobile/android/gradlew'));

    expect((mode % 0o1000).toString(8)).to.equal('755');
  });

  it('adds the mobile root files and workspace entry to the project', () => {
    expect(read(dest, 'package.json')).to.contain('"mobile:dev"');
    expect(read(dest, 'pnpm-workspace.yaml')).to.contain('mobile');
    expect(fs.existsSync(join(dest, '.claude/skills/catalyst-mobile/SKILL.md'))).to.equal(true);
    expect(fs.existsSync(join(dest, 'scripts/mobile-dev.ts'))).to.equal(true);
  });

  it('adds none of it to a project that did not ask', () => {
    const plain = join(tempDir, 'plain');
    renderScaffold(templates, plain, '2.1.0', 'plain');

    expect(fs.existsSync(join(plain, 'mobile'))).to.equal(false);
    expect(fs.existsSync(join(plain, 'scripts/mobile-dev.ts'))).to.equal(false);
    expect(fs.existsSync(join(plain, '.claude/skills/catalyst-mobile'))).to.equal(false);
    expect(read(plain, 'package.json')).to.not.contain('mobile');
    expect(read(plain, 'pnpm-workspace.yaml')).to.not.contain('mobile');
    expect(read(plain, 'aurora.lock.yaml')).to.equal('cliVersion: 2.1.0\npackages: []\n');
  });
});
