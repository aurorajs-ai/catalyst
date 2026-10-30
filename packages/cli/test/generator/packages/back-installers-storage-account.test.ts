/**
 * Backend `storage-account` installer, end to end against a temp backend workspace on top of the
 * wiring `identity` leaves behind. The helpers have their own suites; what is pinned here is what
 * only this installer decides: which composition-root files it touches, with what, and what it
 * tells the app owner. The package owns no tables, so no Drizzle file is touched.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import installStorageAccount from '../../../src/generator/packages/installers/storage-account.js';

const APP_MODULE = `import { Module } from '@nestjs/common';

@Module({
  imports: [],
})
export class AppModule {}
`;

/** `bridges.module.ts` as `identity` leaves it: `IamModule` imported, a token already exported. */
const BRIDGES_MODULE = `import { IamModule } from '@api/iam/iam.module.js';
import { Global, Module } from '@nestjs/common';

@Global()
@Module({
  imports: [IamModule],
  providers: [
    iamClientReaderBridge,
],
  exports: [
    IAM_CLIENT_READER,
],
})
export class BridgesModule {}
`;

const squash = (text: string) => text.replaceAll(/\s+/g, ' ');

describe('backend installer — storage-account', () => {
  let root: string;
  let originalCwd: string;
  let backendDir: string;
  let execCalls: string[];

  const src = (...segments: string[]) => join(backendDir, 'src', ...segments);
  const read = (...segments: string[]) => fs.readFileSync(src(...segments), 'utf8');

  function write(content: string, ...segments: string[]): void {
    fs.mkdirSync(join(src(...segments), '..'), { recursive: true });
    fs.writeFileSync(src(...segments), content, 'utf8');
  }

  function buildContext(): PackageInstallerContext {
    const project = new Project({
      compilerOptions: { allowJs: true, skipLibCheck: true },
      manipulationSettings: {
        indentationText: IndentationText.TwoSpaces,
        newLineKind: NewLineKind.LineFeed,
        quoteKind: QuoteKind.Single,
        usePrefixAndSuffixTextForRename: false,
        useTrailingCommas: false,
      },
      skipAddingFilesFromTsConfig: true,
    });
    return {
      codeWriterFor: (boundedContextName: string) =>
        new CodeWriter({
          aggregateName: '',
          apiDirectory: 'api',
          appDirectory: '@app',
          boundedContextName,
          hasI18n: false,
          moduleName: '',
          moduleNames: '',
          srcDirectory: 'backend/src',
        }),
      cwd: backendDir,
      async exec(cmd: string, args: string[]) {
        execCalls.push([cmd, ...args].join(' '));
      },
      async install() {},
      project,
      sourceFile: (...segments: string[]) => project.addSourceFileAtPath(src(...segments)),
    };
  }

  function bridgesArray(propertyName: string): string[] {
    const sf = new Project({ skipAddingFilesFromTsConfig: true }).addSourceFileAtPath(
      src('@bridges', 'bridges.module.ts'),
    );
    const args = sf
      .getClass('BridgesModule')!
      .getDecorator('Module')!
      .getArguments()[0] as import('ts-morph').ObjectLiteralExpression;
    const prop = args.getProperty(propertyName) as import('ts-morph').PropertyAssignment;
    return (prop.getInitializer() as import('ts-morph').ArrayLiteralExpression)
      .getElements()
      .map((el) => el.getText().trim());
  }

  beforeEach(() => {
    originalCwd = process.cwd();
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-storage-'));
    backendDir = join(root, 'backend');
    execCalls = [];
    write(APP_MODULE, 'app.module.ts');
    write(BRIDGES_MODULE, '@bridges', 'bridges.module.ts');
    write("export * from './iam-client-reader.bridge.js';\n", '@bridges', 'providers', 'index.ts');
    fs.writeFileSync(join(backendDir, 'tsconfig.json'), '{}', 'utf8');
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { force: true, recursive: true });
  });

  it('declares StorageAccountModule in app.module.ts', async () => {
    await installStorageAccount(buildContext());

    const text = read('app.module.ts');
    expect(text).to.include(
      "import { StorageAccountModule } from '@api/storage-account/storage-account.module.js'",
    );
    expect(text).to.match(/imports: \[\s*StorageAccountModule\s*\]/);
  });

  it('imports StorageAccountModule in BridgesModule once, with the two bridges and only the two tokens exported', async () => {
    await installStorageAccount(buildContext());

    expect(bridgesArray('imports')).to.deep.equal(['IamModule', 'StorageAccountModule']);
    expect(bridgesArray('providers')).to.deep.equal([
      'iamClientReaderBridge',
      'storageAccountFileManagerBridge',
      'storageAccountSignedUrlBridge',
    ]);
    expect(bridgesArray('exports')).to.deep.equal([
      'IAM_CLIENT_READER',
      'STORAGE_ACCOUNT_FILE_MANAGER',
      'STORAGE_ACCOUNT_SIGNED_URL',
    ]);
    const text = read('@bridges', 'bridges.module.ts');
    expect(text).to.include("from '@bridges/storage-account/file-manager/index.js'");
    expect(text).to.include("from '@bridges/storage-account/signed-url/index.js'");
    expect(text).to.not.match(/Adapter\b/);
  });

  it('adds the two bridge files to the providers barrel without dropping the lines already there', async () => {
    await installStorageAccount(buildContext());

    expect(read('@bridges', 'providers', 'index.ts').split('\n').filter(Boolean)).to.deep.equal([
      "export * from './iam-client-reader.bridge.js';",
      "export * from './storage-account-file-manager.bridge.js';",
      "export * from './storage-account-signed-url.bridge.js';",
    ]);
  });

  it('leaves every touched file byte-identical on a second run', async () => {
    await installStorageAccount(buildContext());
    const files = [['app.module.ts'], ['@bridges', 'bridges.module.ts'], ['@bridges', 'providers', 'index.ts']];
    const first = files.map((segments) => read(...segments));

    await installStorageAccount(buildContext());

    expect(files.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('formats the touched files, then regenerates the GraphQL typings last', async () => {
    await installStorageAccount(buildContext());

    expect(execCalls).to.have.length(2);
    expect(execCalls[0]).to.match(/^npx prettier --write /);
    for (const file of ['src/app.module.ts', 'src/@bridges/bridges.module.ts', 'src/@bridges/providers/index.ts']) {
      expect(execCalls[0], file).to.include(file);
    }

    expect(execCalls[1]).to.equal('npx ts-node generate-typings');
  });

  describe('banner', () => {
    it('states that identity is required and must be installed first', async () => {
      const banner = squash(await installStorageAccount(buildContext()));

      expect(banner).to.match(/requires the identity package/i);
      expect(banner).to.include('catalyst add identity');
    });

    it('lists the steps the app owner still has to do', async () => {
      const banner = squash(await installStorageAccount(buildContext()));

      expect(banner).to.include('storageAccount.fileManager');
      expect(banner).to.match(/IAM panel/);
      expect(banner).to.not.include('db:generate');
      // Every PRIVATE upload throws without it (`storageAccountResolvePrivatePathWithinRoot`).
      expect(banner).to.include('STORAGE_ACCOUNT_PRIVATE_PATH');
    });
  });
});
