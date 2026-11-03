/**
 * Field-schema registration through `declareBackSchemaInBcRelations`: the aggregate lands in
 * `projectFieldSchemas` of the developer-owned `project.composition.ts`, and the generated registry
 * `src/@config/drizzle/aurora-field-schemas.ts` is left untouched.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../../src/generator/domain/model.js';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';

interface Sandbox {
  cleanup: () => void;
  root: string;
  srcDir: string;
}

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-field-schema-registry-'));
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
    root,
    srcDir,
  };
}

function makeCodeWriter(srcDir: string): CodeWriter {
  return new CodeWriter({
    aggregateName: 'IamUser',
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName: 'iam',
    hasI18n: false,
    moduleName: 'user',
    moduleNames: 'users',
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

function makeSchema(
  boundedContextName: string,
  moduleName: string,
  moduleNames: string,
  aggregateName: string,
  hasCustomFields = false,
): ModuleDefinitionSchema {
  return {
    aggregateName,
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName,
    hasAuditing: false,
    hasCustomFields,
    hasOAuth: false,
    hasTenant: false,
    moduleName,
    moduleNames,
  };
}

function registryFilePath(srcDir: string): string {
  return path.join(srcDir, '@config', 'drizzle', 'aurora-field-schemas.ts');
}

function writeRegistryFile(srcDir: string, content: string): string {
  const filePath = registryFilePath(srcDir);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return filePath;
}

function readRegistryFile(srcDir: string): string {
  return fs.readFileSync(registryFilePath(srcDir), 'utf8');
}

const EMPTY_REGISTRY = `import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {};
`;

describe('CodeWriter field-schema registration', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  // ── WIRING guard ──────────────────────────────────────────────────────
  // `declareBackSchemaInBcRelations` registers the aggregate in `projectFieldSchemas` of the
  // developer-owned `project.composition.ts` and leaves the generated registry untouched
  // (task 5.14).
  it('wiring: declareBackSchemaInBcRelations registers the module in project.composition.ts, not in the generated registry', async () => {
    writeRegistryFile(sandbox.srcDir, EMPTY_REGISTRY);
    const compositionPath = path.join(sandbox.srcDir, 'project.composition.ts');
    fs.writeFileSync(
      compositionPath,
      'export const projectDrizzleSchema = {};\nexport const projectDrizzleRelations = {};\nexport const projectFieldSchemas = {};\n',
      'utf8',
    );
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.declareBackSchemaInBcRelations(makeSchema('iam', 'user', 'users', 'IamUser'));

    expect(fs.readFileSync(compositionPath, 'utf8')).to.contain('IamUser: IamUserFieldSchema');
    expect(readRegistryFile(sandbox.srcDir)).to.equal(EMPTY_REGISTRY);
  });
});
