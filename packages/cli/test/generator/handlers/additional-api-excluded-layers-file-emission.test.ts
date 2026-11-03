/**
 * File-tree emission gate for `additionalApis[].excludedLayers`: the REAL,
 * exported `generateAdditionalApiFiles` runs against a temp-dir sandbox and the
 * test asserts which files of the entry exist on disk. The write-time gate
 * (`file-manager.ts`) drops a file whose layer is excluded for the entry being
 * rendered: controllers are `rest`, resolvers `graphql`, the `@app` handler `app`.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { AdditionalApi, GenerationContext, ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';
import type { GenerationResult } from '../../../src/generator/engine/file-manager.js';

import { generateAdditionalApiFiles } from '../../../src/generator/handlers/back.handler.js';
import { getAdditionalApiFileName } from '../../../src/generator/utils/additional-api.js';

const API_PATH = 'iam/tag/custom-op';

function buildSchema(additionalApis: AdditionalApi[], excludedFiles: string[] = []): ModuleDefinitionSchema {
  return {
    additionalApis,
    aggregateName: 'IamTag',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { length: 120, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    excludedFiles,
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'tag',
    moduleNames: 'tags',
  };
}

function ctxOf(schema: ModuleDefinitionSchema): GenerationContext {
  return { baseDir: '', flags: {}, lockFiles: [], overwrittenFiles: [], packageOwnedBoundedContexts: new Map(), schema, scope: 'back' };
}

function makeResult(): GenerationResult {
  return { declaredSurfaceObligations: [], ignoredFiles: [], lockFiles: [], originFiles: [], patchedFiles: [] };
}

function filesUnder(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir, { recursive: true })
    .map(String)
    .filter((entry) => fs.statSync(path.join(dir, entry)).isFile());
}

async function emitted(api: Partial<AdditionalApi>, excludedFiles: string[] = []) {
  const entry = { httpMethod: 'post', path: API_PATH, resolverType: 'mutation', ...api } as AdditionalApi;
  await generateAdditionalApiFiles(ctxOf(buildSchema([entry], excludedFiles)), makeResult());
  const name = getAdditionalApiFileName(entry);

  return {
    controller: filesUnder('src/@api/iam/tag/controllers').includes(`${name}.controller.ts`),
    handler: filesUnder('src/@app/iam/tag').some((file) => file.endsWith(`${name}.handler.ts`)),
    resolver: filesUnder('src/@api/iam/tag/resolvers').includes(`${name}.resolver.ts`),
  };
}

describe('additionalApis excludedLayers — file emission (back.handler.ts::generateAdditionalApiFiles)', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-additional-api-layers-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('writes every file when no layer is excluded', async () => {
    expect(await emitted({})).to.deep.equal({ controller: true, handler: true, resolver: true });
  });

  it('[graphql, ui] writes the controller and the handler, not the resolver', async () => {
    expect(await emitted({ excludedLayers: ['graphql', 'ui'] })).to.deep.equal({
      controller: true,
      handler: true,
      resolver: false,
    });
  });

  it('[rest] writes the resolver and the handler, not the controller', async () => {
    expect(await emitted({ excludedLayers: ['rest'] })).to.deep.equal({
      controller: false,
      handler: true,
      resolver: true,
    });
  });

  it('[app] writes the controller and the resolver, not the handler', async () => {
    expect(await emitted({ excludedLayers: ['app'] })).to.deep.equal({
      controller: true,
      handler: false,
      resolver: true,
    });
  });

  it('excludedFiles still removes a file of a kept layer', async () => {
    const name = getAdditionalApiFileName({ httpMethod: 'post', path: API_PATH, resolverType: 'mutation' });

    expect(
      await emitted({ excludedLayers: ['graphql'] }, [`src/@api/iam/tag/controllers/${name}.controller.ts`]),
    ).to.deep.equal({ controller: false, handler: true, resolver: false });
  });
});
