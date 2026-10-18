/**
 * Backend codegen — the `rest` and `graphql` layers of `excludedOperations`
 * split the two API transports of one operation, and the read and by-id
 * operations become excludable (retire-unconsumed-auth-api, design D1 and D3).
 *
 * One layer decision has to reach every emission site: the file walk, the
 * `@api` barrel (exports and the controller/resolver arrays) and the module
 * SDL. A file that is not written is never exported, registered or declared,
 * and one that is written is. The real generators run against a throwaway
 * project, so the assertions read what lands on disk.
 */

import { expect } from 'chai';

import type { ExcludedOperationEntry } from '../../../src/generator/domain/excluded-operations.js';

import { excludedCreateFixtures } from '../../helpers/excluded-create-fixtures.js';
import { emitModule, type EmittedFiles } from '../../helpers/module-emission.js';

const API_DIR = 'src/@api/iam/baseline-view';
const APP_DIR = 'src/@app/iam/baseline-view';
const SDL_PATH = `${API_DIR}/graphql/iam-baseline-view.graphql`;
const API_INDEX = `${API_DIR}/index.ts`;
const APP_INDEX = `${APP_DIR}/index.ts`;

function emitWith(excludedOperations: ExcludedOperationEntry[]): Promise<EmittedFiles> {
  return emitModule(excludedCreateFixtures(excludedOperations)['view-mode']);
}

function mentions(source: string, className: string): boolean {
  return new RegExp(`\\b${className}\\b`).test(source);
}

/** The body of `export const <name> = [ ... ];`. */
function arrayBody(source: string, name: string): string {
  const match = source.match(new RegExp(`export const ${name} = \\[([\\s\\S]*?)\\];`));
  expect(match, `${name} array not found`).to.not.equal(null);

  return match![1];
}

/** A tenant-scoped module: getRaw and upsert must be gone entirely, whatever the layers declared. */
async function tenantModule(getRawLayers: ExcludedOperationEntry[]): Promise<EmittedFiles> {
  const base = excludedCreateFixtures([])['view-mode'];

  return emitModule({
    ...base,
    aggregateProperties: [...base.aggregateProperties, { name: 'tenantId', nullable: false, type: 'id' }],
    excludedOperations: [...getRawLayers, 'upsert'],
    hasOAuth: true,
    hasTenant: true,
  });
}

describe('backend codegen — rest and graphql layers', () => {
  describe('create excluded from [rest]', () => {
    let files: EmittedFiles;

    before(async () => {
      files = await emitWith([{ layers: ['rest'], operation: 'create' }]);
    });

    it('writes neither the create controller nor the create REST DTO', () => {
      expect(files).to.not.have.property(`${API_DIR}/controllers/iam-create-baseline-view.controller.ts`);
      expect(files).to.not.have.property(`${API_DIR}/dto/iam-create-baseline-view.dto.ts`);
    });

    it('exports neither the controller nor the DTO, from the @api barrel or the dto barrel', () => {
      expect(mentions(files[API_INDEX], 'IamCreateBaselineViewController')).to.equal(false);
      expect(mentions(files[API_INDEX], 'IamCreateBaselineViewDto')).to.equal(false);
      expect(mentions(files[`${API_DIR}/dto/index.ts`], 'IamCreateBaselineViewDto')).to.equal(false);
    });

    it('keeps the create resolver written and registered, and its mutation in the SDL', () => {
      expect(files).to.have.property(`${API_DIR}/resolvers/iam-create-baseline-view.resolver.ts`);
      expect(mentions(arrayBody(files[API_INDEX], 'IamBaselineViewApiResolvers'), 'IamCreateBaselineViewResolver')).to.equal(true);
      expect(files[SDL_PATH]).to.match(/\biamCreateBaselineView\(/);
    });

    it('keeps the @app create handler and service written and exported', () => {
      expect(files).to.have.property(`${APP_DIR}/application/create/iam-create-baseline-view.handler.ts`);
      expect(files).to.have.property(`${APP_DIR}/application/create/iam-create-baseline-view.service.ts`);
      expect(mentions(files[APP_INDEX], 'IamCreateBaselineViewHandler')).to.equal(true);
      expect(mentions(files[APP_INDEX], 'IamCreateBaselineViewService')).to.equal(true);
    });
  });

  describe('create excluded from [graphql]', () => {
    let files: EmittedFiles;

    before(async () => {
      files = await emitWith([{ layers: ['graphql'], operation: 'create' }]);
    });

    it('writes no create resolver and registers none', () => {
      expect(files).to.not.have.property(`${API_DIR}/resolvers/iam-create-baseline-view.resolver.ts`);
      expect(mentions(files[API_INDEX], 'IamCreateBaselineViewResolver')).to.equal(false);
    });

    it('declares no create mutation in the SDL but keeps the create input the @app service imports', () => {
      expect(files[SDL_PATH]).to.not.match(/\biamCreateBaselineView\(/);
      expect(files[SDL_PATH]).to.match(/input IamCreateBaselineViewInput\b/);
      expect(files[SDL_PATH]).to.match(/\biamCreateBaselineViews\(/);
    });

    it('keeps the create controller and the REST DTO written and registered', () => {
      expect(files).to.have.property(`${API_DIR}/controllers/iam-create-baseline-view.controller.ts`);
      expect(files).to.have.property(`${API_DIR}/dto/iam-create-baseline-view.dto.ts`);
      expect(mentions(arrayBody(files[API_INDEX], 'IamBaselineViewApiControllers'), 'IamCreateBaselineViewController')).to.equal(true);
      expect(mentions(files[API_INDEX], 'IamCreateBaselineViewDto')).to.equal(true);
    });

    it('keeps the @app create handler and service written and exported', () => {
      expect(files).to.have.property(`${APP_DIR}/application/create/iam-create-baseline-view.handler.ts`);
      expect(mentions(files[APP_INDEX], 'IamCreateBaselineViewService')).to.equal(true);
    });
  });

  describe('the api shorthand', () => {
    it('generates byte-identical output to [rest, graphql]', async () => {
      const viaApi = await emitWith([{ layers: ['api', 'ui'], operation: 'create' }]);
      const viaPair = await emitWith([{ layers: ['rest', 'graphql', 'ui'], operation: 'create' }]);

      expect(Object.keys(viaApi)).to.deep.equal(Object.keys(viaPair));
      for (const [filePath, content] of Object.entries(viaPair)) {
        expect(viaApi[filePath], filePath).to.equal(content);
      }
    });

    it('a plain create equals its fully spelled-out rest, graphql, app and ui form', async () => {
      const plain = await emitWith(['create']);
      const spelledOut = await emitWith([{ layers: ['rest', 'graphql', 'app', 'ui'], operation: 'create' }]);

      expect(Object.keys(plain)).to.deep.equal(Object.keys(spelledOut));
      for (const [filePath, content] of Object.entries(spelledOut)) {
        expect(plain[filePath], filePath).to.equal(content);
      }
    });

    it('listed together with rest resolves to the union without an error', async () => {
      const viaUnion = await emitWith([{ layers: ['api', 'rest'], operation: 'create' }]);
      const viaApi = await emitWith([{ layers: ['api'], operation: 'create' }]);

      expect(Object.keys(viaUnion)).to.deep.equal(Object.keys(viaApi));
      expect(viaUnion).to.not.have.property(`${API_DIR}/resolvers/iam-create-baseline-view.resolver.ts`);
      expect(viaUnion).to.not.have.property(`${API_DIR}/controllers/iam-create-baseline-view.controller.ts`);
    });
  });

  describe('paginate excluded from [rest, graphql, ui]', () => {
    let files: EmittedFiles;

    before(async () => {
      files = await emitWith([{ layers: ['rest', 'graphql', 'ui'], operation: 'paginate' }]);
    });

    it('writes no paginate controller or resolver, registers none, and declares no query field', () => {
      expect(files).to.not.have.property(`${API_DIR}/controllers/iam-paginate-baseline-views.controller.ts`);
      expect(files).to.not.have.property(`${API_DIR}/resolvers/iam-paginate-baseline-views.resolver.ts`);
      expect(mentions(files[API_INDEX], 'IamPaginateBaselineViewsController')).to.equal(false);
      expect(mentions(files[API_INDEX], 'IamPaginateBaselineViewsResolver')).to.equal(false);
      expect(files[SDL_PATH]).to.not.match(/\biamPaginateBaselineViews\(/);
    });

    it('keeps the other read fields in the SDL', () => {
      expect(files[SDL_PATH]).to.match(/\biamGetBaselineViews\(/);
    });

    it('keeps the @app paginate handler and service written and exported', () => {
      expect(files).to.have.property(`${APP_DIR}/application/paginate/iam-paginate-baseline-views.handler.ts`);
      expect(files).to.have.property(`${APP_DIR}/application/paginate/iam-paginate-baseline-views.service.ts`);
      expect(mentions(files[APP_INDEX], 'IamPaginateBaselineViewsHandler')).to.equal(true);
      expect(mentions(files[APP_INDEX], 'IamPaginateBaselineViewsService')).to.equal(true);
    });
  });

  describe('plain deleteById', () => {
    let files: EmittedFiles;

    before(async () => {
      files = await emitWith(['deleteById']);
    });

    it('writes no controller, resolver, handler or service of deleteById', () => {
      expect(files).to.not.have.property(`${API_DIR}/controllers/iam-delete-baseline-view-by-id.controller.ts`);
      expect(files).to.not.have.property(`${API_DIR}/resolvers/iam-delete-baseline-view-by-id.resolver.ts`);
      expect(files).to.not.have.property(`${APP_DIR}/application/delete/iam-delete-baseline-view-by-id.handler.ts`);
      expect(files).to.not.have.property(`${APP_DIR}/application/delete/iam-delete-baseline-view-by-id.service.ts`);
    });

    it('exports and registers none of them, and declares no mutation field', () => {
      const barrels = `${files[API_INDEX]}\n${files[APP_INDEX]}`;

      expect(barrels).to.not.match(/\bIamDeleteBaselineViewById(Controller|Resolver|Handler|Service)\b/);
      expect(files[SDL_PATH]).to.not.match(/\biamDeleteBaselineViewById\(/);
    });

    it('keeps the delete-many vertical', () => {
      expect(files).to.have.property(`${API_DIR}/controllers/iam-delete-baseline-views.controller.ts`);
      expect(files[SDL_PATH]).to.match(/\biamDeleteBaselineViews\(/);
    });
  });

  describe('findById excluded from [rest]', () => {
    let files: EmittedFiles;

    before(async () => {
      files = await emitWith([{ layers: ['rest'], operation: 'findById' }]);
    });

    it('writes and registers no findById controller', () => {
      expect(files).to.not.have.property(`${API_DIR}/controllers/iam-find-baseline-view-by-id.controller.ts`);
      expect(mentions(files[API_INDEX], 'IamFindBaselineViewByIdController')).to.equal(false);
    });

    it('keeps the findById resolver, SDL query field, handler and service', () => {
      expect(files).to.have.property(`${API_DIR}/resolvers/iam-find-baseline-view-by-id.resolver.ts`);
      expect(files[SDL_PATH]).to.match(/\biamFindBaselineViewById\(/);
      expect(files).to.have.property(`${APP_DIR}/application/find/iam-find-baseline-view-by-id.handler.ts`);
      expect(files).to.have.property(`${APP_DIR}/application/find/iam-find-baseline-view-by-id.service.ts`);
    });
  });

  describe('updateById excluded from [rest]', () => {
    it('removes the controller and keeps the by-id REST DTO, the resolver and the @app artifacts', async () => {
      const files = await emitWith([{ layers: ['rest'], operation: 'updateById' }]);

      expect(files).to.not.have.property(`${API_DIR}/controllers/iam-update-baseline-view-by-id.controller.ts`);
      expect(files).to.have.property(`${API_DIR}/dto/iam-update-baseline-view-by-id.dto.ts`);
      expect(mentions(files[`${API_DIR}/dto/index.ts`], 'IamUpdateBaselineViewByIdDto')).to.equal(true);
      expect(files).to.have.property(`${API_DIR}/resolvers/iam-update-baseline-view-by-id.resolver.ts`);
      expect(files).to.have.property(`${APP_DIR}/application/update/iam-update-baseline-view-by-id.handler.ts`);
    });
  });

  describe('every operation excluded', () => {
    const EVERY_OPERATION = [
      'count',
      'create',
      'createBatch',
      'delete',
      'deleteById',
      'find',
      'findById',
      'get',
      'getRaw',
      'max',
      'min',
      'paginate',
      'sum',
      'update',
      'updateAndIncrement',
      'updateById',
      'upsert',
    ];
    let files: EmittedFiles;

    before(async () => {
      files = await emitWith(EVERY_OPERATION);
    });

    it('emits an @api index whose controller and resolver arrays are empty', () => {
      expect(arrayBody(files[API_INDEX], 'IamBaselineViewApiControllers').trim()).to.equal('');
      expect(arrayBody(files[API_INDEX], 'IamBaselineViewApiResolvers').trim()).to.equal('');
    });

    it('writes no controller, resolver, handler or service file', () => {
      const operationFiles = Object.keys(files).filter((filePath) =>
        /\.(controller|resolver|handler|service)(\.spec)?\.ts$/.test(filePath),
      );

      expect(operationFiles).to.deep.equal([]);
    });

    it('declares no query and no mutation field in the SDL', () => {
      expect(files[SDL_PATH]).to.not.match(/\biam[A-Z]\w*BaselineViews?(ById)?\(/);
    });
  });

  describe('guards that need an operation gone entirely', () => {
    it('accepts a tenant module whose getRaw is excluded from rest, graphql and app', async () => {
      const files = await tenantModule([{ layers: ['rest', 'graphql', 'app'], operation: 'getRaw' }]);

      expect(Object.keys(files).filter((filePath) => filePath.includes('-get-raw-'))).to.deep.equal([]);
    });

    it('accepts the same module when the transports are declared through api', async () => {
      const files = await tenantModule([{ layers: ['api', 'app'], operation: 'getRaw' }]);

      expect(Object.keys(files).filter((filePath) => filePath.includes('-get-raw-'))).to.deep.equal([]);
    });

    it('still refuses a tenant module whose getRaw leaves its @app layer emitted', async () => {
      let message = '';
      try {
        await tenantModule([{ layers: ['rest', 'graphql'], operation: 'getRaw' }]);
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.match(/does not exclude 'getRaw'/);
    });

    it('still refuses a tenant module whose getRaw leaves one transport emitted', async () => {
      let message = '';
      try {
        await tenantModule([{ layers: ['rest', 'app'], operation: 'getRaw' }]);
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.match(/does not exclude 'getRaw'/);
    });
  });
});
