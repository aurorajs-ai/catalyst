/**
 * Backend codegen — `additionalApis[].excludedLayers` decides every artifact
 * of an additional API: the `@api` barrel (controller = `rest`, resolver =
 * `graphql`), the `@app` barrel (handler = `app`) and the module SDL field
 * (`graphql`). Each assertion names one layer gate, so removing that gate in a
 * template makes it fail.
 */

import { expect } from 'chai';
import path from 'node:path';

import type { AdditionalApi } from '../../../src/generator/domain/model.js';

import { PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import {
  getAdditionalApiFileName,
  getClassNameAdditionalApi,
  getResolverNameAdditionalApi,
} from '../../../src/generator/domain/property-filters.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const API_BARREL = path.join(getTemplatesDir(), 'backend', '@api', '__module_name__', 'index.ts.eta');
const APP_BARREL = path.join(getTemplatesDir(), 'backend', '@app', '__module_name__', 'index.ts.eta');
const SDL = path.join(
  getTemplatesDir(),
  'backend',
  '@api',
  '__module_name__',
  'graphql',
  '__bounded_context_name__-__module_name__.graphql.eta',
);

const ENUMS = { propertyType: PROPERTY_TYPE, relationshipType: RELATIONSHIP_TYPE };

const BASE_SCHEMA = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasOAuth: true,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

const apiOf = (excludedLayers?: AdditionalApi['excludedLayers'], resolverType: 'mutation' | 'query' = 'mutation'): AdditionalApi => ({
  ...(excludedLayers ? { excludedLayers } : {}),
  httpMethod: 'post',
  path: 'iam/tag/custom-op',
  resolverType,
});

const schemaOf = (api: AdditionalApi, overrides: Record<string, unknown> = {}) => ({
  ...BASE_SCHEMA,
  additionalApis: [api],
  ...overrides,
});

/** Class names the barrels reference for the additional API under test. */
function namesOf(api: AdditionalApi) {
  return {
    controller: `${getClassNameAdditionalApi(api)}Controller`,
    field: getResolverNameAdditionalApi(api),
    handler: `${getClassNameAdditionalApi(api)}Handler`,
    resolver: `${getClassNameAdditionalApi(api)}Resolver`,
  };
}

const MUTATION_RESOLVERS = [
  'iam-create-tag.resolver.ts',
  'iam-create-tags.resolver.ts',
  'iam-update-tag-by-id.resolver.ts',
  'iam-update-tags.resolver.ts',
  'iam-upsert-tag.resolver.ts',
  'iam-delete-tag-by-id.resolver.ts',
  'iam-delete-tags.resolver.ts',
];

describe('backend codegen — additionalApis excludedLayers', () => {
  describe('REST-only entry (excludedLayers: [graphql, ui])', () => {
    const api = apiOf(['graphql', 'ui']);
    const names = namesOf(api);

    it('keeps the controller in the @api barrel and drops the resolver everywhere', () => {
      const out = render(API_BARREL, { schema: schemaOf(api) });

      expect(out).to.contain(`${names.controller} }`);
      expect(out).to.contain(`  ${names.controller},`);
      expect(out).to.not.contain(names.resolver);
    });

    it('keeps the handler in the @app barrel', () => {
      const out = render(APP_BARREL, { schema: schemaOf(api) });

      expect(out).to.contain(`import { ${names.handler} }`);
      expect(out).to.contain(`  ${names.handler},`);
    });

    it('declares no SDL field', () => {
      const out = render(SDL, { schema: schemaOf(api), ...ENUMS });

      expect(out).to.not.contain(`${names.field}(`);
    });
  });

  describe('GraphQL-only entry (excludedLayers: [rest])', () => {
    const api = apiOf(['rest']);
    const names = namesOf(api);

    it('drops the controller and keeps the resolver in the @api barrel', () => {
      const out = render(API_BARREL, { schema: schemaOf(api) });

      expect(out).to.not.contain(names.controller);
      expect(out).to.contain(`import { ${names.resolver} }`);
      expect(out).to.contain(`  ${names.resolver},`);
    });

    it('keeps the SDL field and the @app handler', () => {
      expect(render(SDL, { schema: schemaOf(api), ...ENUMS })).to.contain(`${names.field}(`);
      expect(render(APP_BARREL, { schema: schemaOf(api) })).to.contain(`import { ${names.handler} }`);
    });
  });

  describe('entry excluded from the application layer (excludedLayers: [app])', () => {
    const api = apiOf(['app']);
    const names = namesOf(api);

    it('drops the handler from the @app barrel and keeps the transports', () => {
      const app = render(APP_BARREL, { schema: schemaOf(api) });

      expect(app).to.not.contain(names.handler);
      expect(render(API_BARREL, { schema: schemaOf(api) })).to.contain(`import { ${names.controller} }`);
      expect(render(API_BARREL, { schema: schemaOf(api) })).to.contain(`import { ${names.resolver} }`);
      expect(render(SDL, { schema: schemaOf(api), ...ENUMS })).to.contain(`${names.field}(`);
    });
  });

  describe('api shorthand', () => {
    it('renders the same barrel and SDL as [rest, graphql]', () => {
      const viaShorthand = schemaOf(apiOf(['api']));
      const viaExpanded = schemaOf(apiOf(['rest', 'graphql']));
      const names = namesOf(apiOf(['api']));
      const apiBarrel = render(API_BARREL, { schema: viaShorthand });
      const sdl = render(SDL, { schema: viaShorthand, ...ENUMS });

      expect(apiBarrel).to.not.contain(names.controller);
      expect(apiBarrel).to.not.contain(names.resolver);
      expect(sdl).to.not.contain(`${names.field}(`);
      expect(apiBarrel).to.equal(render(API_BARREL, { schema: viaExpanded }));
      expect(sdl).to.equal(render(SDL, { schema: viaExpanded, ...ENUMS }));
    });
  });

  describe('SDL operation blocks', () => {
    it('drops an emptied type Mutation block', () => {
      const api = apiOf(['graphql']);
      const out = render(SDL, {
        schema: schemaOf(api, {
          excludedFiles: MUTATION_RESOLVERS.map((fileName) => `src/@api/iam/tag/resolvers/${fileName}`),
        }),
        ...ENUMS,
      });

      expect(out).to.not.contain('type Mutation');
      expect(out).to.contain('type Query {');
    });

    it('keeps the Mutation block when the entry is only excluded from another layer', () => {
      const api = apiOf(['rest']);
      const out = render(SDL, {
        schema: schemaOf(api, {
          excludedFiles: MUTATION_RESOLVERS.map((fileName) => `src/@api/iam/tag/resolvers/${fileName}`),
        }),
        ...ENUMS,
      });

      expect(out).to.match(/type Mutation \{\s*# additionalApis/);
    });

    it('drops an emptied type Query block for a query entry', () => {
      const api = apiOf(['graphql'], 'query');
      const out = render(SDL, {
        schema: schemaOf(api, { excludedOperations: ['count', 'find', 'findById', 'get', 'getRaw', 'max', 'min', 'paginate', 'sum'] }),
        ...ENUMS,
      });

      expect(out).to.not.contain('type Query');
    });
  });

  describe('excludedFiles on a kept layer', () => {
    it('still removes the controller of an entry whose graphql layer is excluded', () => {
      const api = apiOf(['graphql']);
      const names = namesOf(api);
      const schema = schemaOf(api, {
        excludedFiles: [`src/@api/iam/tag/controllers/${getAdditionalApiFileName(api)}.controller.ts`],
      });
      const out = render(API_BARREL, { schema });

      expect(out).to.not.contain(names.controller);
      expect(out).to.not.contain(names.resolver);
      expect(render(APP_BARREL, { schema })).to.contain(`import { ${names.handler} }`);
    });
  });
});
