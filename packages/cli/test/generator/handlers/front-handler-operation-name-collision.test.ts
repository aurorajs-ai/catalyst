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
    packageOwnedBoundedContexts: new Map(),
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
        /Declare a moduleNames that differs in PascalCase from moduleName \(e\.g\. a proper plural\) in the aggregate's \*\.module\.yaml and regenerate\./,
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

    it('does NOT throw when the colliding additionalApi is excluded from the ui layer', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/create', { excludedLayers: ['ui'] })],
        boundedContextName: 'iam',
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.not.throw();
    });

    it('still throws when the colliding additionalApi is excluded from the graphql layer only', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/create', { excludedLayers: ['graphql'] })],
        boundedContextName: 'iam',
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.throw(/IamCreateUser/);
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

    // Judgment Day round 1 (confirmed warning): the guard used to compare
    // against ALL TEN standard names unconditionally, but six of them
    // (create/createBatch/updateById/update/deleteById/delete) are only
    // emitted by graphql.ts.eta when NOT in excludedOperations — see the
    // template's own allowCreate/allowInsert/... gates. An additionalApi
    // deriving a name that collides with an EXCLUDED standard operation must
    // NOT be flagged: that operation simply does not exist in the emitted
    // SDL, so there is nothing to collide with.
    it('(fix) does NOT throw when the additionalApi collides with a standard name that IS excluded', () => {
      // 'iam/create/user' -> bc='iam', action='create', segments=['user']
      // -> derived name 'IamCreateUser' == opCreate for bc='iam', mod='user'.
      // But 'create' is excluded, so opCreate is never emitted.
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/create')],
        boundedContextName: 'iam',
        excludedOperations: ['create'],
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.not.throw();
    });

    // add-excluded-operation-layers, design D6: the guard keeps requiring the FULL exclusion of
    // the standard operation, so it is never narrower than what the run emits. The accepted
    // cost: a `ui`-excluded create still aborts on a collision its document would not have caused.
    it('still throws when the colliding create is excluded from the api layer only', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/create')],
        boundedContextName: 'iam',
        excludedOperations: [{ layers: ['api'], operation: 'create' }],
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.throw(/IamCreateUser/);
    });

    it('still throws when the colliding create is excluded from [api, ui] but keeps its app layer', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/create')],
        boundedContextName: 'iam',
        excludedOperations: [{ layers: ['api', 'ui'], operation: 'create' }],
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.throw(/IamCreateUser/);
    });

    // retire-unconsumed-auth-api: updateById now has backend layers, so `ui` alone is no longer
    // its FULL exclusion. The guard keeps requiring every layer, with the same accepted cost.
    it('still throws when the colliding updateById is excluded from the ui layer only', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/by/id/update')],
        boundedContextName: 'iam',
        excludedOperations: [{ layers: ['ui'], operation: 'updateById' }],
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.throw(/IamUpdateUserById/);
    });

    it('does NOT throw when the colliding updateById is excluded from rest, graphql, app and ui', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/by/id/update')],
        boundedContextName: 'iam',
        excludedOperations: [{ layers: ['api', 'app', 'ui'], operation: 'updateById' }],
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.not.throw();
    });

    it('does NOT throw when the colliding create is excluded from every layer by a qualified entry', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/create')],
        boundedContextName: 'iam',
        excludedOperations: [{ layers: ['api', 'app', 'ui'], operation: 'create' }],
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.not.throw();
    });

    it('(fix, complementary) STILL throws when the colliding standard operation is NOT excluded', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/user/create')],
        boundedContextName: 'iam',
        excludedOperations: [],
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.throw(/IamCreateUser/);
    });

    it('(fix, complementary) still throws on a collision with an ALWAYS-emitted standard op (opGet, not excludable)', () => {
      // 'iam/get/users' -> 'IamGetUsers' == opGet for bc='iam', mods='users'.
      const schema = makeSchema({
        additionalApis: [additionalApi('iam/users/get')],
        boundedContextName: 'iam',
        excludedOperations: ['create', 'createBatch', 'update', 'updateById', 'delete', 'deleteById'],
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.throw(/IamGetUsers/);
    });

    // Judgment Day round 1 (confirmed warning): the guard used to call
    // `getClassNameAdditionalApi` for EVERY additionalApi, including ones
    // with NO `resolverType` (query/mutation) — the frontend template
    // (`getAdditionalApiQueries`/`getAdditionalApiMutations`) never touches
    // those, so validating them checks a surface the template never emits.
    // A REST-only additionalApi's path is free to have its own shape
    // (including fewer than 3 segments), which used to abort with a raw,
    // module-less "Invalid additional api path" error.
    it('(fix) does NOT throw for an additionalApi with no resolverType, even with a malformed (<3 segment) path', () => {
      const schema = makeSchema({
        additionalApis: [
          { httpMethod: 'get', path: 'short/path' } as AdditionalApi,
        ],
        boundedContextName: 'iam',
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.not.throw();
    });

    it('(fix) a malformed path on an additionalApi the template DOES emit (resolverType set) throws naming the module and the remedy', () => {
      const schema = makeSchema({
        additionalApis: [additionalApi('short/path')],
        boundedContextName: 'iam',
        moduleName: 'user',
        moduleNames: 'users',
      });

      expect(() => validateOperationNameCollision(schema)).to.throw(/iam\/user/);
      expect(() => validateOperationNameCollision(schema)).to.throw(/short\/path/);
      expect(() => validateOperationNameCollision(schema)).to.throw(/at least 3 segments/);
    });
  });
});
