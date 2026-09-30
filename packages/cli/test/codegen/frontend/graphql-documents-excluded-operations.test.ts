/**
 * SPEC CONFORMITY gate, finding F6a. The six-verb `excludedOperations` gate in
 * `__module_name__.graphql.ts.eta` had NO test anywhere: a mutation run proved
 * that ungating `allowCreate` left the entire suite green, on the one bullet
 * `frontend-graphql-documents` R2 calls "the primary purpose of the change".
 *
 * `list-detail-config-excluded-operations.test.ts` covers only the CONFIG layer
 * — its own header says the raw graphql gate "is useless if the config still
 * imports". Both halves need pinning; this file is the graphql half.
 *
 * One case per verb (absent when excluded) plus a baseline (all six present
 * when nothing is excluded), so a regression on any single verb names itself.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_GRAPHQL = `${TEMPLATES_DIR}/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta`;

/** The YAML operation key paired with the document the template exports for it. */
const VERBS: ReadonlyArray<readonly [operation: string, exportedDocument: string]> = [
  ['create', 'createMutation'],
  ['createBatch', 'insertMutation'],
  ['updateById', 'updateByIdMutation'],
  ['update', 'updateMutation'],
  ['deleteById', 'deleteByIdMutation'],
  ['delete', 'deleteMutation'],
];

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

function schemaWithExclusions(
  excludedOperations: NonNullable<ModuleDefinitionSchema['excludedOperations']>,
): ModuleDefinitionSchema {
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

/** `export const <name>` — matching the bare name would also hit an interpolation. */
const exportOf = (documentName: string): string => `export const ${documentName}`;

describe('frontend codegen — graphql.ts documents respect excludedOperations', () => {
  it('baseline: with nothing excluded, all six write documents are emitted', () => {
    const out = render(TEMPLATE_GRAPHQL, buildTemplateData(schemaWithExclusions([])));

    for (const [, exportedDocument] of VERBS) {
      expect(out, `${exportedDocument} must be emitted when nothing is excluded`).to.include(
        exportOf(exportedDocument),
      );
    }
  });

  for (const [operation, exportedDocument] of VERBS) {
    it(`${operation} excluded: no ${exportedDocument}, every other write document survives`, () => {
      const out = render(TEMPLATE_GRAPHQL, buildTemplateData(schemaWithExclusions([operation])));

      expect(out, `${exportedDocument} must be absent when ${operation} is excluded`).to.not.include(
        exportOf(exportedDocument),
      );

      // The gate must be per-verb: excluding one must not take a sibling with it.
      for (const [otherOperation, otherDocument] of VERBS) {
        if (otherOperation === operation) continue;
        expect(out, `${otherDocument} must survive when only ${operation} is excluded`).to.include(
          exportOf(otherDocument),
        );
      }
    });
  }

  // add-excluded-operation-layers: the mutation document belongs to the `ui` layer.
  it('create excluded from [api, ui]: no createMutation, every other write document survives', () => {
    const out = render(
      TEMPLATE_GRAPHQL,
      buildTemplateData(schemaWithExclusions([{ layers: ['api', 'ui'], operation: 'create' }])),
    );

    expect(out).to.not.include(exportOf('createMutation'));
    for (const [operation, exportedDocument] of VERBS) {
      if (operation === 'create') continue;
      expect(out, `${exportedDocument} must survive`).to.include(exportOf(exportedDocument));
    }
  });

  it('create excluded from [api] only: createMutation is still emitted', () => {
    const out = render(
      TEMPLATE_GRAPHQL,
      buildTemplateData(schemaWithExclusions([{ layers: ['api'], operation: 'create' }])),
    );

    expect(out).to.include(exportOf('createMutation'));
  });

  it('create excluded from [app] only: createMutation is still emitted', () => {
    const out = render(
      TEMPLATE_GRAPHQL,
      buildTemplateData(schemaWithExclusions([{ layers: ['app'], operation: 'create' }])),
    );

    expect(out).to.include(exportOf('createMutation'));
  });

  it('the read documents are never gated by a write exclusion', () => {
    const out = render(
      TEMPLATE_GRAPHQL,
      buildTemplateData(schemaWithExclusions(VERBS.map(([operation]) => operation))),
    );

    for (const readDocument of ['paginationQuery', 'getQuery', 'findByIdQuery', 'findQuery']) {
      expect(out, `${readDocument} must survive every write exclusion`).to.include(
        exportOf(readDocument),
      );
    }
  });
});
