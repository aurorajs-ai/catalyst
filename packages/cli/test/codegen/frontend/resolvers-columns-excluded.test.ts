/**
 * Frontend codegen — `<mod>.resolvers.ts` must not import or call
 * `get<Mod>StandaloneColumns` when the YAML excludes `<mod>.columns.ts`
 * (`excludedFiles`), exactly like the features barrel (`index.ts.eta`) already
 * does. Measured on `iam/user`: the proposal imported `../user.columns`, a file
 * the same YAML declares as not emitted.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATE_RESOLVERS = `${getTemplatesDir()}/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta`;

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: 'M',
    i18nStrategy: 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

/** A module with a many-to-one FK, so the list resolver derives `relations` from the columns file. */
function schemaWithForeignKey(excludedFiles: string[]): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamUser',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      {
        name: 'accountId',
        nullable: false,
        relationship: { aggregateName: 'IamAccount', avoidConstraint: false, field: 'account', modulePath: 'iam/account', type: 'many-to-one' },
        type: 'relationship',
      },
    ],
    boundedContextName: 'iam',
    excludedFiles,
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: 'user',
    moduleNames: 'users',
  } as unknown as ModuleDefinitionSchema;
}

type Excluded = NonNullable<ModuleDefinitionSchema['excludedOperations']>;

function withExclusions(schema: ModuleDefinitionSchema, excludedOperations: Excluded): ModuleDefinitionSchema {
  return { ...schema, excludedOperations };
}

const ALL_LAYERS = ['rest', 'graphql', 'ui'] as const;

describe('frontend codegen — resolvers.ts emission gates', () => {
  describe('columns file (excludedFiles)', () => {
    it('baseline: columns emitted, the resolver imports and calls getUserStandaloneColumns', () => {
      const out = render(TEMPLATE_RESOLVERS, buildTemplateData(schemaWithForeignKey([])));

      expect(out).to.include("from '../user.columns'");
      expect(out).to.include('const columns = getUserStandaloneColumns();');
      expect(out).to.include('getRelationsNode(columns)');
    });

    it('user.columns.ts excluded: no columns import, no dangling identifier', () => {
      const out = render(
        TEMPLATE_RESOLVERS,
        buildTemplateData(schemaWithForeignKey(['src/app/domains/admin/apps/iam/user/user.columns.ts'])),
      );

      expect(out).to.not.include('user.columns');
      expect(out).to.not.include('getUserStandaloneColumns');
      expect(out).to.not.include('getRelationsNode');
      expect(out).to.not.match(/^\s*relations,$/m);
      expect(out).to.include('userListResolver');
    });
  });

  describe('paginate / findById (ui layer)', () => {
    it('baseline: nothing excluded, all three resolvers are emitted', () => {
      const out = render(TEMPLATE_RESOLVERS, buildTemplateData(schemaWithForeignKey([])));

      expect(out).to.include('userListResolver');
      expect(out).to.include('userNewResolver');
      expect(out).to.include('userDetailResolver');
    });

    it('paginate excluded: no ListResolver, no list-config / pagination symbols, the others survive', () => {
      const out = render(
        TEMPLATE_RESOLVERS,
        buildTemplateData(withExclusions(schemaWithForeignKey([]), ['paginate'])),
      );

      expect(out).to.not.include('userListResolver');
      expect(out).to.not.include('USER_LIST_CONFIG');
      expect(out).to.not.include('user.list-config');
      expect(out).to.not.include('queryPaginate');
      expect(out).to.not.include('getRelationsNode');
      expect(out).to.not.include('user.columns');
      expect(out).to.include('userNewResolver');
      expect(out).to.include('userDetailResolver');
    });

    it('findById excluded: no DetailResolver, no detail-config / findById symbols, the others survive', () => {
      const out = render(
        TEMPLATE_RESOLVERS,
        buildTemplateData(withExclusions(schemaWithForeignKey([]), ['findById'])),
      );

      expect(out).to.not.include('userDetailResolver');
      expect(out).to.not.include('USER_DETAIL_CONFIG');
      expect(out).to.not.include('user.detail-config');
      expect(out).to.not.include('queryFindById');
      expect(out).to.include('userListResolver');
      expect(out).to.include('userNewResolver');
    });

    it('paginate and findById excluded from [rest, graphql, ui]: only NewResolver is left, with no dangling import', () => {
      const out = render(
        TEMPLATE_RESOLVERS,
        buildTemplateData(
          withExclusions(schemaWithForeignKey(['src/app/domains/admin/apps/iam/user/user.columns.ts']), [
            { layers: [...ALL_LAYERS], operation: 'paginate' },
            { layers: [...ALL_LAYERS], operation: 'findById' },
          ]),
        ),
      );

      expect(out).to.not.include('userListResolver');
      expect(out).to.not.include('userDetailResolver');
      expect(out).to.not.match(/from '@aurora'/);
      expect(out).to.not.match(/from 'rxjs'/);
      expect(out).to.not.match(/from '\.\//);
      expect(out).to.not.include('aurora.types');
      expect(out).to.include("import { type ResolveFn } from '@angular/router';");
      expect(out).to.include('export const userNewResolver: ResolveFn<boolean> = () => {');
    });
  });
});
