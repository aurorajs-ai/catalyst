/**
 * Backend codegen — a layer-qualified `excludedOperations` entry splits the
 * `@api` surface of an operation from its `@app` use case
 * (add-excluded-operation-layers, design D1).
 *
 * The same layer decision has to reach every emission site: the file walk, the
 * `@app` and `@api` module barrels, and the module SDL. A file that is not
 * written must never be exported, registered or declared, and a file that is
 * written must be. The real generators run against a throwaway project, so the
 * assertions read what lands on disk.
 */

import { expect } from 'chai';

import { excludedCreateFixtures } from '../../helpers/excluded-create-fixtures.ts';
import { emitModule, type EmittedFiles } from '../../helpers/module-emission.ts';

const APP_DIR = 'src/@app/iam/baseline-view';
const API_DIR = 'src/@api/iam/baseline-view';

const API_CREATE_FILES = [
  `${API_DIR}/controllers/iam-create-baseline-view.controller.ts`,
  `${API_DIR}/resolvers/iam-create-baseline-view.resolver.ts`,
];

const APP_CREATE_FILES = [
  `${APP_DIR}/application/create/iam-create-baseline-view.handler.ts`,
  `${APP_DIR}/application/create/iam-create-baseline-view.service.ts`,
];

const CREATE_CLASSES_API = ['IamCreateBaselineViewController', 'IamCreateBaselineViewResolver'];
const CREATE_CLASSES_APP = ['IamCreateBaselineViewHandler', 'IamCreateBaselineViewService'];

function emitWithCreateExcluded(layers: ('api' | 'app' | 'ui')[]): Promise<EmittedFiles> {
  const schema = excludedCreateFixtures([{ layers, operation: 'create' }])['view-mode'];

  return emitModule(schema);
}

function mentions(source: string, className: string): boolean {
  return new RegExp(`\\b${className}\\b`).test(source);
}

/** The body of `export const <name> = [ ... ];` — the array a bounded-context module spreads in. */
function arrayBody(source: string, name: string): string {
  const match = source.match(new RegExp(`export const ${name} = \\[([\\s\\S]*?)\\];`));
  expect(match, `${name} array not found`).to.not.equal(null);

  return match![1];
}

const SDL_PATH = `${API_DIR}/graphql/iam-baseline-view.graphql`;

/** Emitted backend files that belong to `operationSlug` (`upsert`, `get-raw`), in either layer. */
function backendFilesOf(files: EmittedFiles, operationSlug: string): string[] {
  return Object.keys(files).filter(
    (filePath) =>
      (filePath.startsWith('src/@api/') || filePath.startsWith('src/@app/')) &&
      filePath.includes(`-${operationSlug}-`),
  );
}

type Layer = 'api' | 'app' | 'ui';

/** A tenant-scoped module (getRaw and upsert must be gone) that also declares a createOnly field. */
async function emitGuardedModule(getRawLayers: Layer[], upsertLayers: Layer[]): Promise<EmittedFiles> {
  const base = excludedCreateFixtures([])['view-mode'];

  return emitModule({
    ...base,
    aggregateProperties: [
      ...base.aggregateProperties,
      { name: 'tenantId', nullable: false, type: 'id' },
      { createOnly: true, maxLength: 36, name: 'externalCode', nullable: false, type: 'varchar' },
    ],
    excludedOperations: [
      { layers: getRawLayers, operation: 'getRaw' },
      { layers: upsertLayers, operation: 'upsert' },
    ],
    hasOAuth: true,
    hasTenant: true,
  });
}

describe('backend codegen — layer-qualified create exclusion', () => {
  describe('create excluded from [api, ui] (public create removed, internal create kept)', () => {
    let files: EmittedFiles;

    before(async () => {
      files = await emitWithCreateExcluded(['api', 'ui']);
    });

    it('writes no @api create controller or resolver', () => {
      for (const filePath of API_CREATE_FILES) {
        expect(files, filePath).to.not.have.property(filePath);
      }
    });

    it('writes the @app create handler and service', () => {
      for (const filePath of APP_CREATE_FILES) {
        expect(files, filePath).to.have.property(filePath);
      }
    });

    it('exports the @app create handler and service from the module barrel', () => {
      const barrel = files[`${APP_DIR}/index.ts`];

      for (const className of CREATE_CLASSES_APP) {
        expect(mentions(barrel, className), className).to.equal(true);
      }
    });

    it('registers the @app create handler and service in the module arrays', () => {
      const barrel = files[`${APP_DIR}/index.ts`];

      expect(mentions(arrayBody(barrel, 'IamBaselineViewHandlers'), 'IamCreateBaselineViewHandler')).to.equal(true);
      expect(mentions(arrayBody(barrel, 'IamBaselineViewServices'), 'IamCreateBaselineViewService')).to.equal(true);
    });

    it('leaves the @api barrel without create controller or resolver entries, and keeps the other operations', () => {
      const barrel = files[`${API_DIR}/index.ts`];

      for (const className of CREATE_CLASSES_API) {
        expect(mentions(barrel, className), className).to.equal(false);
      }

      expect(mentions(arrayBody(barrel, 'IamBaselineViewApiControllers'), 'IamPaginateBaselineViewsController')).to.equal(true);
      expect(mentions(arrayBody(barrel, 'IamBaselineViewApiResolvers'), 'IamPaginateBaselineViewsResolver')).to.equal(true);
    });

    it('declares no create mutation in the SDL, keeps the create input type the @app service imports, and keeps the other mutations', () => {
      const sdl = files[`${API_DIR}/graphql/iam-baseline-view.graphql`];

      expect(sdl).to.not.match(/\biamCreateBaselineView\(/);
      expect(sdl).to.match(/input IamCreateBaselineViewInput\b/);
      expect(sdl).to.match(/\biamCreateBaselineViews\(/);
    });
  });

  describe('create excluded from [app] (public create kept, internal create removed)', () => {
    let files: EmittedFiles;

    before(async () => {
      files = await emitWithCreateExcluded(['app']);
    });

    it('writes the @api create controller and resolver', () => {
      for (const filePath of API_CREATE_FILES) {
        expect(files, filePath).to.have.property(filePath);
      }
    });

    it('writes no @app create handler or service', () => {
      for (const filePath of APP_CREATE_FILES) {
        expect(files, filePath).to.not.have.property(filePath);
      }
    });

    it('exports and registers no @app create handler or service', () => {
      const barrel = files[`${APP_DIR}/index.ts`];

      for (const className of CREATE_CLASSES_APP) {
        expect(mentions(barrel, className), className).to.equal(false);
      }
    });

    it('keeps the @api create controller and resolver in the @api barrel and the create mutation in the SDL', () => {
      const barrel = files[`${API_DIR}/index.ts`];

      for (const className of CREATE_CLASSES_API) {
        expect(mentions(barrel, className), className).to.equal(true);
      }

      expect(files[`${API_DIR}/graphql/iam-baseline-view.graphql`]).to.match(/\biamCreateBaselineView\(/);
    });
  });

describe('backend codegen — qualified full exclusion of guarded operations emits no vertical', () => {
  describe('getRaw and upsert excluded from [api, app]', () => {
    let files: EmittedFiles;

    before(async () => {
      files = await emitGuardedModule(['api', 'app'], ['api', 'app']);
    });

    it('writes no @api or @app getRaw file', () => {
      expect(backendFilesOf(files, 'get-raw')).to.deep.equal([]);
    });

    it('writes no @api or @app upsert file', () => {
      expect(backendFilesOf(files, 'upsert')).to.deep.equal([]);
    });

    it('declares neither the getRaw query nor the upsert mutation in the SDL, and keeps the others', () => {
      const sdl = files[SDL_PATH];

      expect(sdl).to.not.match(/\biamGetRawBaselineViews\(/);
      expect(sdl).to.not.match(/\biamUpsertBaselineView\(/);
      expect(sdl).to.match(/\biamPaginateBaselineViews\(/);
    });

    it('exports and registers neither vertical in the @app and @api barrels', () => {
      const barrels = `${files[`${APP_DIR}/index.ts`]}\n${files[`${API_DIR}/index.ts`]}`;

      for (const className of ['GetRawBaselineViews', 'UpsertBaselineView']) {
        expect(barrels, className).to.not.match(new RegExp(`\\bIam${className}(Handler|Service|Controller|Resolver)\\b`));
      }
    });
  });

  describe('createOnly module with upsert excluded from [api, app] by a qualified entry', () => {
    it('generates, keeps the createOnly field-schema entry, and emits no upsert artifact', async () => {
      const base = excludedCreateFixtures([{ layers: ['api', 'app'], operation: 'upsert' }])['view-mode'];
      const files = await emitModule({
        ...base,
        aggregateProperties: [
          ...base.aggregateProperties,
          { createOnly: true, maxLength: 36, name: 'externalCode', nullable: false, type: 'varchar' },
        ],
      });

      expect(backendFilesOf(files, 'upsert')).to.deep.equal([]);
      expect(files[SDL_PATH]).to.not.match(/\biamUpsertBaselineView\(/);
      expect(files[`${APP_DIR}/domain/iam-baseline-view.field-schema.ts`]).to.match(/createOnly: true/);
    });
  });

  describe('control: upsert excluded from [api] only, on a module no guard covers', () => {
    it('still writes the @app upsert handler and service and no @api upsert file', async () => {
      const files = await emitModule(
        excludedCreateFixtures([{ layers: ['api'], operation: 'upsert' }])['view-mode'],
      );
      const upsertFiles = backendFilesOf(files, 'upsert');

      expect(upsertFiles).to.not.deep.equal([]);
      expect(upsertFiles.every((filePath) => filePath.startsWith('src/@app/'))).to.equal(true);
    });
  });
});
});
