/**
 * static-graphql-documents — operation-name collision fail-fast.
 *
 * `graphql.ts.eta` derives `opCreate = <Bc>Create<ModPascal>` (create-one) and
 * `opInsert = <Bc>Create<ModsPascal>` (create-many, `insertMutation`). When an
 * aggregate declares `moduleName`/`moduleNames` whose PascalCase forms are
 * IDENTICAL (e.g. an irregular/invariant plural, or a copy-paste mistake),
 * both mutations share the SAME literal operation name. `typescript-operations`
 * keeps a GLOBAL registry of operation names — two operations sharing one name
 * corrupt/collide the generated `<Op>Mutation`/`<Op>MutationVariables` types.
 *
 * `validateOperationNameCollision` is a pure schema check (mirrors the
 * existing `validateGridMultiNotInDialog` fail-fast precedent in the same
 * file) — no disk/template rendering required to exercise it directly.
 * `generateFrontModule` calls it FIRST, ahead of `generateTranslationFiles`
 * (step 1), so no file is written for the offending aggregate.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type {
  AdditionalApi,
  GenerationContext,
  ModuleDefinitionSchema,
} from '../../../src/generator/domain/model.js';

import {
  generateFrontModule,
  validateOperationNameCollision,
} from '../../../src/generator/handlers/front.handler.js';

function makeSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'ToolsSoftware',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'tools',
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'software',
    moduleNames: 'software',
    ...overrides,
  };
}

/**
 * path 'iam/user/create' -> bc='iam' (shift), action='create' (pop),
 * segments=['user'] -> getClassNameAdditionalApi = 'Iam' + 'Create' + 'User' =
 * 'IamCreateUser', which is EXACTLY the standard opCreate name for
 * boundedContextName='iam', moduleName='user'.
 */
function additionalApi(
  path: string,
  overrides: Partial<AdditionalApi> = {},
): AdditionalApi {
  return { httpMethod: 'post', path, resolverType: 'mutation', ...overrides };
}

function makeCtx(schema: ModuleDefinitionSchema): GenerationContext {
  return {
    baseDir: '',
    flags: {},
    lockFiles: [],
    overwrittenFiles: [],
    schema,
    scope: 'front',
  };
}

/** `generateTranslationFiles` output dir for the fixture schema (bcKebab = 'tools'). */
function translationsDir(): string {
  return path.join('public', 'i18n', 'tools');
}

describe('operation-name collision fail-fast (opCreate === opInsert)', () => {
  describe('validateOperationNameCollision — pure schema check', () => {
    it('throws when toPascalCase(moduleName) === toPascalCase(moduleNames)', () => {
      const schema = makeSchema({ moduleName: 'software', moduleNames: 'software' });

      expect(() => validateOperationNameCollision(schema)).to.throw();
    });

    it('the error names <bc>/<module>', () => {
      const schema = makeSchema({ moduleName: 'software', moduleNames: 'software' });

      expect(() => validateOperationNameCollision(schema)).to.throw(/tools\/software/);
    });

    it('the error names moduleName and moduleNames', () => {
      const schema = makeSchema({ moduleName: 'software', moduleNames: 'software' });

      expect(() => validateOperationNameCollision(schema)).to.throw(/moduleName/);
      expect(() => validateOperationNameCollision(schema)).to.throw(/moduleNames/);
    });

    it('the error states the remedy: declare a different moduleNames', () => {
      const schema = makeSchema({ moduleName: 'software', moduleNames: 'software' });

      expect(() => validateOperationNameCollision(schema)).to.throw(
        /Declare a moduleNames that differs in PascalCase from moduleName \(e\.g\. a proper plural\) in the aggregate's \*\.aurora\.yaml and regenerate\./,
      );
    });

    it('does NOT throw for regular singular/plural pairs', () => {
      const schema = makeSchema({ moduleName: 'permission', moduleNames: 'permissions' });

      expect(() => validateOperationNameCollision(schema)).to.not.throw();
    });

    it('does NOT throw for hyphenated bounded-context modules (o-auth/scope)', () => {
      const schema = makeSchema({
        boundedContextName: 'o-auth',
        moduleName: 'scope',
        moduleNames: 'scopes',
      });

      expect(() => validateOperationNameCollision(schema)).to.not.throw();
    });
  });

  describe('generateFrontModule — fail-fast runs BEFORE any file is written', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-front-module-op-collision-'));
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('throws AND leaves the translations directory (step 1 of generateFrontModule) unwritten', async () => {
      const schema = makeSchema({ moduleName: 'software', moduleNames: 'software' });

      let thrown: Error | undefined;
      try {
        await generateFrontModule(makeCtx(schema));
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown, 'generateFrontModule must throw for a moduleName/moduleNames collision').to
        .exist;
      expect(thrown!.message).to.match(/tools\/software/);

      expect(fs.existsSync(translationsDir())).to.equal(false);
    });
  });

  describe('additionalApi collision guard (follow-up #8)', () => {
    it('throws when an additionalApi collides with a standard operation name', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/create')],
        boundedContextName: 'iam',
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.throw();
    });

    it('the standard-operation collision error names <bc>/<module> and the colliding name', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/create')],
        boundedContextName: 'iam',
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.throw(/iam\/user/);
      expect(() => validateOperationNameCollision(schema)).to.throw(/IamCreateUser/);
    });

    it('throws when two additionalApis of the same schema derive the same name', () => {
      const schema = makeSchema({
        additionalApis: [
          additionalApi('iam/user/sync'),
          additionalApi('iam/user/sync', { httpMethod: 'get', resolverType: 'query' }),
        ],
        boundedContextName: 'iam',
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.throw(/IamSyncUser/);
    });

    it('does NOT throw for a non-colliding additionalApi (IamForgotPasswordUser)', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/forgot-password', { httpMethod: 'get', resolverType: 'query' })],
        boundedContextName: 'iam',
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.not.throw();
    });
  });
});
