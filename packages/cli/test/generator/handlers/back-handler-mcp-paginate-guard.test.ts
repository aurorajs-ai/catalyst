/**
 * A module declaring `hasMcp: true` is read through its `paginate` operation: excluding it leaves the MCP
 * entry pointing at a GraphQL query that is not emitted. Generation must abort before any file is written.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type {
  GenerationContext,
  ModuleDefinitionSchema,
} from '../../../src/generator/domain/model.js';

import {
  generateBackModule,
  validateMcpRequiresPaginate,
} from '../../../src/generator/handlers/back.handler.js';

function makeSchema(overrides: Partial<ModuleDefinitionSchema> = {}): ModuleDefinitionSchema {
  return {
    aggregateName: 'FixtureItem',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'fixture',
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasMcp: true,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'item',
    moduleNames: 'items',
    ...overrides,
  };
}

function makeCtx(schema: ModuleDefinitionSchema): GenerationContext {
  return {
    baseDir: '',
    flags: {},
    lockFiles: [],
    overwrittenFiles: [],
    packageOwnedBoundedContexts: new Map(),
    schema,
    scope: 'back',
  };
}

describe('hasMcp paginate guard', () => {
  describe('validateMcpRequiresPaginate — pure schema check', () => {
    it('throws naming the module when paginate is excluded', () => {
      const schema = makeSchema({ excludedOperations: ['paginate'] });

      expect(() => validateMcpRequiresPaginate(schema)).to.throw(/fixture\/item/);
      expect(() => validateMcpRequiresPaginate(schema)).to.throw(/hasMcp/);
      expect(() => validateMcpRequiresPaginate(schema)).to.throw(/paginate/);
    });

    it('throws when paginate is excluded only from one layer', () => {
      const schema = makeSchema({ excludedOperations: [{ layers: ['api'], operation: 'paginate' }] });

      expect(() => validateMcpRequiresPaginate(schema)).to.throw(/paginate/);
    });

    it('does not throw when paginate is emitted', () => {
      expect(() => validateMcpRequiresPaginate(makeSchema())).to.not.throw();
      expect(() => validateMcpRequiresPaginate(makeSchema({ excludedOperations: ['getRaw'] }))).to.not.throw();
    });

    it('does not throw for an unflagged module that excludes paginate', () => {
      const schema = makeSchema({ excludedOperations: ['paginate'], hasMcp: undefined });

      expect(() => validateMcpRequiresPaginate(schema)).to.not.throw();
    });
  });

  describe('generateBackModule — fails BEFORE any file is written', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-back-module-mcp-paginate-'));
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('throws AND writes no @app files when a flagged module excludes paginate', async () => {
      let thrown: Error | undefined;
      try {
        await generateBackModule(makeCtx(makeSchema({ excludedOperations: ['paginate'] })));
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown, 'generateBackModule must throw').to.exist;
      expect(thrown!.message).to.match(/fixture\/item/);
      expect(fs.existsSync(path.join('src', '@app'))).to.equal(false);
    });
  });
});
