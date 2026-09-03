import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';

interface Sandbox {
  cleanup: () => void;
  originalCwd: string;
  root: string;
  srcDir: string;
}

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-icons-'));
  const srcDir = path.join(root, 'src');
  fs.mkdirSync(srcDir, { recursive: true });
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'NodeNext',
        target: 'ES2022',
      },
    }),
    'utf8',
  );

  const originalCwd = process.cwd();
  process.chdir(root);

  return {
    cleanup() {
      process.chdir(originalCwd);
      fs.rmSync(root, { force: true, recursive: true });
    },
    originalCwd,
    root,
    srcDir,
  };
}

function makeCodeWriter(srcDir: string): CodeWriter {
  return new CodeWriter({
    aggregateName: 'IamUser',
    apiDirectory: 'app/@api',
    appDirectory: 'app/@app',
    boundedContextName: 'iam',
    hasI18n: false,
    moduleName: 'user',
    moduleNames: 'users',
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

function navContainerPath(srcDir: string, bcKebab: string): string {
  return path.join(
    srcDir,
    'app',
    'domains',
    'admin',
    'apps',
    bcKebab,
  );
}

function writeNavigation(
  srcDir: string,
  bcKebab: string,
  bcCamel: string,
  body: string,
): void {
  const dir = navContainerPath(srcDir, bcKebab);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, `${bcKebab}.navigation.ts`),
    `import type { NavItem } from '../../layout/sidebar/types';\n\nexport const ${bcCamel}Navigation: NavItem[] = ${body};\n`,
    'utf8',
  );
}

function readAggregator(srcDir: string, bcKebab: string): string {
  return fs.readFileSync(
    path.join(navContainerPath(srcDir, bcKebab), `${bcKebab}-icons.providers.ts`),
    'utf8',
  );
}

describe("CodeWriter icons", () => {
  describe('CodeWriter.generateFrontIconsProviders', () => {
    let sandbox: Sandbox;

    beforeEach(() => {
      sandbox = makeSandbox();
    });

    afterEach(() => {
      sandbox.cleanup();
    });

    it('emits sorted, deduplicated icon set from root + nested NavItems', async () => {
      writeNavigation(
        sandbox.srcDir,
        'iam',
        'iam',
        `[
          {
            title: 'IAM',
            translation: 'navigation.IAM',
            url: '/iam',
            icon: 'lucideShield',
            items: [
              { title: 'Tags', translation: 'navigation.Tags', url: '/iam/tag', icon: 'lucideTag' },
              { title: 'Users', translation: 'navigation.Users', url: '/iam/user', icon: 'lucideUsers' },
              { title: 'Roles', translation: 'navigation.Roles', url: '/iam/role', icon: 'lucideUsers' },
            ],
          },
        ]`,
      );

      await makeCodeWriter(sandbox.srcDir).generateFrontIconsProviders('src', 'iam');

      const out = readAggregator(sandbox.srcDir, 'iam');
      expect(out).to.contain(
        "import { lucideShield, lucideTag, lucideUsers } from '@ng-icons/lucide';",
      );
      expect(out).to.contain('export const iamIcons = {');
      expect(out).to.contain('  lucideShield,\n  lucideTag,\n  lucideUsers,');
      expect((out.match(/lucideUsers/g) ?? []).length).to.equal(2); // one in import, one in object literal
    });

    it('emits empty aggregator when navigation declares no icons', async () => {
      writeNavigation(
        sandbox.srcDir,
        'iam',
        'iam',
        `[
          {
            title: 'IAM',
            translation: 'navigation.IAM',
            url: '/iam',
            items: [
              { title: 'Users', translation: 'navigation.Users', url: '/iam/user' },
            ],
          },
        ]`,
      );

      await makeCodeWriter(sandbox.srcDir).generateFrontIconsProviders('src', 'iam');

      const out = readAggregator(sandbox.srcDir, 'iam');
      expect(out).to.not.contain("from '@ng-icons/lucide'");
      expect(out).to.contain('export const iamIcons = {};');
    });

    it('is a no-op when the navigation file does not exist', async () => {
      await makeCodeWriter(sandbox.srcDir).generateFrontIconsProviders('src', 'iam');

      expect(
        fs.existsSync(
          path.join(navContainerPath(sandbox.srcDir, 'iam'), 'iam-icons.providers.ts'),
        ),
      ).to.equal(false);
    });
  });

  describe('CodeWriter.registerBcAggregatorInNavMain', () => {
    let sandbox: Sandbox;

    beforeEach(() => {
      sandbox = makeSandbox();
    });

    afterEach(() => {
      sandbox.cleanup();
    });

    function writeNavMain(body: string): string {
      const dir = path.join(
        sandbox.srcDir,
        'app',
        'domains',
        'admin',
        'layout',
        'sidebar',
      );
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, 'nav-main.ts');
      fs.writeFileSync(file, body, 'utf8');
      return file;
    }

    const baseNavMain = `
  import { Component } from '@angular/core';
  import { provideIcons } from '@ng-icons/core';
  import { lucideSquareTerminal } from '@ng-icons/lucide';

  @Component({
    selector: 'app-nav-main',
    providers: [
      provideIcons({
        lucideSquareTerminal,
      }),
    ],
    template: '',
  })
  export class NavMain {}
  `;

    it('adds the import and spread on first registration', async () => {
      const file = writeNavMain(baseNavMain);

      await makeCodeWriter(sandbox.srcDir).registerBcAggregatorInNavMain('src', 'iam');

      const out = fs.readFileSync(file, 'utf8');
      expect(out).to.contain(
        "import { iamIcons } from '../../apps/iam/iam-icons.providers'",
      );
      expect(out).to.contain('...iamIcons');
      expect(out).to.contain('lucideSquareTerminal'); // framework icon preserved
    });

    it('is a no-op on second registration for the same BC', async () => {
      writeNavMain(baseNavMain);
      const writer = makeCodeWriter(sandbox.srcDir);

      await writer.registerBcAggregatorInNavMain('src', 'iam');
      const after1 = fs.readFileSync(
        path.join(sandbox.srcDir, 'app/domains/admin/layout/sidebar/nav-main.ts'),
        'utf8',
      );

      await writer.registerBcAggregatorInNavMain('src', 'iam');
      const after2 = fs.readFileSync(
        path.join(sandbox.srcDir, 'app/domains/admin/layout/sidebar/nav-main.ts'),
        'utf8',
      );

      expect(after2).to.equal(after1);
    });

    it('appends spreads for multiple BCs in registration order', async () => {
      writeNavMain(baseNavMain);
      const writer = makeCodeWriter(sandbox.srcDir);

      await writer.registerBcAggregatorInNavMain('src', 'iam');
      await writer.registerBcAggregatorInNavMain('src', 'commerce');

      const out = fs.readFileSync(
        path.join(sandbox.srcDir, 'app/domains/admin/layout/sidebar/nav-main.ts'),
        'utf8',
      );
      const iamPos = out.indexOf('...iamIcons');
      const commercePos = out.indexOf('...commerceIcons');
      expect(iamPos).to.be.greaterThan(0);
      expect(commercePos).to.be.greaterThan(iamPos);
    });

    it('skips with warning when provideIcons argument is non-canonical', async () => {
      const customNavMain = `
  import { Component } from '@angular/core';
  import { provideIcons } from '@ng-icons/core';

  const allIcons = {};

  @Component({
    selector: 'app-nav-main',
    providers: [provideIcons(allIcons)],
    template: '',
  })
  export class NavMain {}
  `;
      const file = writeNavMain(customNavMain);
      const before = fs.readFileSync(file, 'utf8');

      await makeCodeWriter(sandbox.srcDir).registerBcAggregatorInNavMain('src', 'iam');

      const after = fs.readFileSync(file, 'utf8');
      expect(after).to.equal(before);
    });

    it('is a no-op when nav-main.ts does not exist', async () => {
      await makeCodeWriter(sandbox.srcDir).registerBcAggregatorInNavMain('src', 'iam');
      // No file to assert; the call returning without throwing is the assertion.
    });
  });
});
