/**
 * Frontend codegen — the four read documents (`paginate`, `get`, `findById`,
 * `find`) belong to the `ui` layer exactly like the six mutations
 * (retire-unconsumed-auth-api, design D4).
 *
 * `graphql-codegen` validates every document against the backend schema, so a
 * document for a query field the backend no longer declares breaks the build.
 * Three levels are pinned: the documents template (document and type imports),
 * the two config templates that import them, and the whole emitted module
 * (no file may reference a read document the template no longer exports).
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { getStandardOperationNames } from '../../../src/generator/domain/operation-names.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { excludedCreateFixtures } from '../../helpers/excluded-create-fixtures.js';
import { emitModule } from '../../helpers/module-emission.js';

const TEMPLATES_DIR = getTemplatesDir();
const DATA_ACCESS = `${TEMPLATES_DIR}/frontend/module/__module_name__/data-access`;
const TEMPLATE_GRAPHQL = `${DATA_ACCESS}/__module_name__.graphql.ts.eta`;
const TEMPLATE_LIST_CONFIG = `${DATA_ACCESS}/__module_name__.list-config.ts.eta`;
const TEMPLATE_DETAIL_CONFIG = `${DATA_ACCESS}/__module_name__.detail-config.ts.eta`;

type Excluded = NonNullable<ModuleDefinitionSchema['excludedOperations']>;

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

function schemaWithExclusions(excludedOperations: Excluded): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamPermission',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    excludedOperations,
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: 'permission',
    moduleNames: 'permissions',
  };
}

const NAMES = getStandardOperationNames({ boundedContextName: 'iam', moduleName: 'permission', moduleNames: 'permissions' });

/** The YAML operation, the document the template exports, and the operation name its type imports carry. */
const READS: ReadonlyArray<{ document: string; name: string; operation: string }> = [
  { document: 'paginationQuery', name: NAMES.opPaginate, operation: 'paginate' },
  { document: 'getQuery', name: NAMES.opGet, operation: 'get' },
  { document: 'findByIdQuery', name: NAMES.opFindById, operation: 'findById' },
  { document: 'findQuery', name: NAMES.opFind, operation: 'find' },
];

const exportOf = (documentName: string): string => `export const ${documentName}`;
const hasTypeImport = (out: string, name: string): boolean =>
  new RegExp(`type ${name}Query\\b|type ${name}QueryVariables\\b`).test(out);

describe('frontend codegen — read documents respect excludedOperations (ui layer)', () => {
  describe('graphql.ts.eta', () => {
    it('baseline: with nothing excluded, the four reads and their type imports are emitted', () => {
      const out = render(TEMPLATE_GRAPHQL, buildTemplateData(schemaWithExclusions([])));

      for (const { document, name } of READS) {
        expect(out, document).to.include(exportOf(document));
        expect(hasTypeImport(out, name), `${name} type imports`).to.equal(true);
      }
    });

    for (const { document, name, operation } of READS) {
      it(`${operation} excluded: no ${document}, no type imports of ${name}, every other read survives`, () => {
        const out = render(TEMPLATE_GRAPHQL, buildTemplateData(schemaWithExclusions([operation])));

        expect(out).to.not.include(exportOf(document));
        expect(hasTypeImport(out, name), `${name} type imports`).to.equal(false);
        expect(out).to.not.match(new RegExp(`\\bquery ${name}\\b`));

        for (const other of READS) {
          if (other.operation === operation) continue;
          expect(out, `${other.document} must survive`).to.include(exportOf(other.document));
          expect(hasTypeImport(out, other.name), `${other.name} type imports must survive`).to.equal(true);
        }
      });

      it(`${operation} excluded from [rest, graphql, ui]: no ${document}`, () => {
        const out = render(
          TEMPLATE_GRAPHQL,
          buildTemplateData(schemaWithExclusions([{ layers: ['rest', 'graphql', 'ui'], operation }])),
        );

        expect(out).to.not.include(exportOf(document));
        expect(hasTypeImport(out, name)).to.equal(false);
      });

      it(`${operation} excluded from [graphql] only: ${document} is still emitted, the ui layer decides`, () => {
        const out = render(
          TEMPLATE_GRAPHQL,
          buildTemplateData(schemaWithExclusions([{ layers: ['graphql'], operation }])),
        );

        expect(out).to.include(exportOf(document));
        expect(hasTypeImport(out, name)).to.equal(true);
      });

      it(`${operation} excluded from [api, app] without ui: ${document} is still emitted`, () => {
        const out = render(
          TEMPLATE_GRAPHQL,
          buildTemplateData(schemaWithExclusions([{ layers: ['api', 'app'], operation }])),
        );

        expect(out).to.include(exportOf(document));
      });
    }

    it('the write documents are not touched by a read exclusion', () => {
      const out = render(
        TEMPLATE_GRAPHQL,
        buildTemplateData(schemaWithExclusions(READS.map(({ operation }) => operation))),
      );

      for (const document of ['createMutation', 'updateByIdMutation', 'deleteByIdMutation']) {
        expect(out, document).to.include(exportOf(document));
      }
    });
  });

  describe('list-config.ts.eta', () => {
    it('baseline: both the pagination and the get documents are wired', () => {
      const out = render(TEMPLATE_LIST_CONFIG, buildTemplateData(schemaWithExclusions([])));

      expect(out).to.include('queryPagination: paginationQuery');
      expect(out).to.include('queryGet: getQuery');
    });

    it('paginate excluded: no pagination document import or property, keeps the get document', () => {
      const out = render(TEMPLATE_LIST_CONFIG, buildTemplateData(schemaWithExclusions(['paginate'])));

      expect(out).to.not.include('paginationQuery');
      expect(out).to.not.include('queryPagination');
      expect(out).to.not.include('paginationKey');
      expect(out).to.include('queryGet: getQuery');
    });

    it('get excluded: no get document import or property, keeps the pagination document', () => {
      const out = render(TEMPLATE_LIST_CONFIG, buildTemplateData(schemaWithExclusions(['get'])));

      expect(out).to.not.match(/\bgetQuery\b/);
      expect(out).to.not.include('queryGet');
      expect(out).to.not.include('getKey');
      expect(out).to.include('queryPagination: paginationQuery');
    });

    it('paginate excluded from [graphql] only: the pagination document is still wired', () => {
      const out = render(
        TEMPLATE_LIST_CONFIG,
        buildTemplateData(schemaWithExclusions([{ layers: ['graphql'], operation: 'paginate' }])),
      );

      expect(out).to.include('queryPagination: paginationQuery');
    });
  });

  describe('detail-config.ts.eta', () => {
    it('baseline: the findById document is wired', () => {
      const out = render(TEMPLATE_DETAIL_CONFIG, buildTemplateData(schemaWithExclusions([])));

      expect(out).to.include('queryObject: findByIdQuery');
    });

    it('findById excluded: no findById document import or property, keeps the mutations', () => {
      const out = render(TEMPLATE_DETAIL_CONFIG, buildTemplateData(schemaWithExclusions(['findById'])));

      expect(out).to.not.include('findByIdQuery');
      expect(out).to.not.include('queryObject');
      expect(out).to.not.include('objectKey');
      expect(out).to.include('mutationCreateObject: createMutation');
      expect(out).to.include('mutationUpdateObject: updateByIdMutation');
    });

    it('findById excluded from [rest, graphql] only: the document is still wired', () => {
      const out = render(
        TEMPLATE_DETAIL_CONFIG,
        buildTemplateData(schemaWithExclusions([{ layers: ['rest', 'graphql'], operation: 'findById' }])),
      );

      expect(out).to.include('queryObject: findByIdQuery');
    });
  });

  describe('the whole emitted module', () => {
    for (const mode of ['view-mode', 'dialog-mode'] as const) {
      it(`${mode}: with the four reads excluded, no frontend file references a read document or its types`, async () => {
        const schema = excludedCreateFixtures(READS.map(({ operation }) => operation))[mode];
        const names = getStandardOperationNames(schema);
        const files = await emitModule(schema);
        const frontendFiles = Object.entries(files).filter(([filePath]) => filePath.startsWith('src/app/'));

        expect(frontendFiles.length, 'frontend files emitted').to.be.greaterThan(0);

        const staleReferences = [
          /\bpaginationQuery\b/,
          /\bgetQuery\b/,
          /\bfindByIdQuery\b/,
          /\bfindQuery\b/,
          new RegExp(`\\b${names.opPaginate}Query`),
          new RegExp(`\\b${names.opGet}Query`),
          new RegExp(`\\b${names.opFindById}Query`),
          new RegExp(`\\b${names.opFind}Query`),
        ];

        for (const [filePath, content] of frontendFiles) {
          for (const stale of staleReferences) {
            expect(content, `${filePath} references ${stale}`).to.not.match(stale);
          }
        }
      });
    }

    it('with only paginate excluded, the other three documents are still exported by the emitted documents file', async () => {
      const schema = excludedCreateFixtures(['paginate'])['view-mode'];
      const files = await emitModule(schema);
      const documents = Object.entries(files).find(([filePath]) => filePath.endsWith('.graphql.ts'))![1];

      expect(documents).to.not.include(exportOf('paginationQuery'));
      for (const document of ['getQuery', 'findByIdQuery', 'findQuery']) {
        expect(documents, document).to.include(exportOf(document));
      }
    });
  });
});
