import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type {
  ModuleDefinitionSchema,
  Property,
} from '../../../src/generator/domain/model.js';

import {
  findFkProperty,
  getI18nTableRelations,
  getLinkedLabelRelations,
  getTargetDisplayFieldInfo,
  getTargetDisplayFieldRelations,
} from '../../../src/generator/domain/cross-schema-resolver.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '..', '..', 'codegen', 'frontend', '__fixtures__');

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function makeSchema(
  bc: string,
  mod: string,
  props: Property[],
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamX',
    aggregateProperties: props,
    boundedContextName: bc,
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: mod,
    moduleNames: mod + 's',
  };
}

describe('cross-schema-resolver', () => {
  describe('findFkProperty', () => {
    it('returns the property name when the child has a single many-to-one back-reference', () => {
      const child = makeSchema('iam', 'permission', [
        { name: 'id', type: 'id' },
        {
          name: 'boundedContextId',
          relationship: {
            aggregateName: 'IamBoundedContext',
            avoidConstraint: false,
            field: 'boundedContext',
            modulePath: 'iam/bounded-context',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);

      expect(findFkProperty(child, 'iam/bounded-context')).to.equal(
        'boundedContextId',
      );
    });

    it('returns the FIRST many-to-one back-reference when the child has multiple', () => {
      // Defensive: should not happen often, but the contract is "first by YAML order".
      const child = makeSchema('iam', 'permission', [
        { name: 'id', type: 'id' },
        {
          name: 'firstBcId',
          relationship: {
            aggregateName: 'IamBoundedContext',
            avoidConstraint: false,
            field: 'firstBc',
            modulePath: 'iam/bounded-context',
            type: 'many-to-one',
          },
          type: 'id',
        },
        {
          name: 'secondBcId',
          relationship: {
            aggregateName: 'IamBoundedContext',
            avoidConstraint: false,
            field: 'secondBc',
            modulePath: 'iam/bounded-context',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);

      expect(findFkProperty(child, 'iam/bounded-context')).to.equal('firstBcId');
    });

    it('throws when the child has no back-reference to the parent', () => {
      const child = makeSchema('iam', 'permission', [
        { name: 'id', type: 'id' },
        { name: 'name', type: 'varchar' },
      ]);

      expect(() => findFkProperty(child, 'iam/bounded-context')).to.throw(
        /No many-to-one back-reference found/,
      );
    });

    it('ignores relationships of other types (one-to-many, many-to-many, one-to-one)', () => {
      const child = makeSchema('iam', 'permission', [
        {
          name: 'siblings',
          relationship: {
            aggregateName: 'IamBoundedContext',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/bounded-context',
            type: 'many-to-many',
          },
          type: 'relationship',
        },
        {
          name: 'profile',
          relationship: {
            aggregateName: 'IamBoundedContext',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/bounded-context',
            type: 'one-to-one',
          },
          type: 'relationship',
        },
      ]);

      expect(() => findFkProperty(child, 'iam/bounded-context')).to.throw(
        /No many-to-one back-reference found/,
      );
    });

    it('ignores many-to-one relationships pointing to a different parent', () => {
      const child = makeSchema('iam', 'permission', [
        {
          name: 'roleId',
          relationship: {
            aggregateName: 'IamRole',
            avoidConstraint: false,
            field: 'role',
            modulePath: 'iam/role',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);

      expect(() => findFkProperty(child, 'iam/bounded-context')).to.throw(
        /No many-to-one back-reference found/,
      );
    });
  });

  describe('getTargetDisplayFieldInfo', () => {
    it('target with embedded-i18n displayField reports the derived names', () => {
      const info = withFixturesCwd(() => getTargetDisplayFieldInfo('iam/section'));

      expect(info).to.deep.equal({
        i18nName: 'labelI18n',
        isEmbeddedI18n: true,
        isTextDisplayField: true,
        name: 'label',
        searchTextName: 'labelI18nSearchText',
      });
    });

    // A table-strategy i18n displayField gets the same info as a plain text one: the backend
    // searches and sorts it through the relation.
    it('target with table-strategy i18n displayField reports the same shape as a plain text target', () => {
      const info = withFixturesCwd(() => getTargetDisplayFieldInfo('iam/section-table'));

      expect(info).to.deep.equal({
        isEmbeddedI18n: false,
        isTextDisplayField: true,
        name: 'label',
      });
    });

    it('target with plain scalar displayField is not embedded, not table-i18n', () => {
      const info = withFixturesCwd(() =>
        getTargetDisplayFieldInfo('iam/widget-with-i18n-relations'),
      );

      expect(info).to.deep.equal({
        isEmbeddedI18n: false,
        isTextDisplayField: true,
        name: 'name',
      });
    });

    // Defect F (harden-generator-emission-contract, design.md D12): a target
    // whose displayField resolves to a non-text type (here `id`, a Postgres
    // `uuid` column) must NOT be reported as searchable/filterable-eligible.
    it('target whose displayField resolves to a non-text type (id/uuid) reports isTextDisplayField: false', () => {
      const info = withFixturesCwd(() => getTargetDisplayFieldInfo('iam/section-id-display'));

      expect(info).to.deep.equal({
        isEmbeddedI18n: false,
        isTextDisplayField: false,
        name: 'id',
        nonTextSqlTypeNoun: 'uuid',
      });
    });
  });

  describe('relation path display fields', () => {
    it('getTargetDisplayFieldRelations returns the relations of a dotted target', () => {
      expect(
        withFixturesCwd(() => getTargetDisplayFieldRelations('iam/dotted-target')),
      ).to.deep.equal(['tenant']);
    });

    it('getTargetDisplayFieldRelations returns [] for a flat-template target', () => {
      expect(
        withFixturesCwd(() => getTargetDisplayFieldRelations('iam/permission')),
      ).to.deep.equal([]);
    });

    it('getTargetDisplayFieldInfo of a dotted target reports the first flat field with its text shape', () => {
      const info = withFixturesCwd(() => getTargetDisplayFieldInfo('iam/dotted-target'));

      expect(info).to.deep.equal({
        isEmbeddedI18n: false,
        isTextDisplayField: true,
        name: 'code',
      });
    });

    describe('getLinkedLabelRelations', () => {
      const relationProperty = (
        type: 'many-to-many' | 'many-to-one',
        widget: string,
        modulePath = 'iam/dotted-target',
      ): Property =>
        ({
          name: type === 'many-to-many' ? 'partners' : 'targetId',
          nullable: true,
          relationship: {
            aggregateName: 'IamDottedTarget',
            avoidConstraint: false,
            field: type === 'many-to-many' ? undefined : 'target',
            modulePath,
            type,
          },
          type: type === 'many-to-many' ? 'relationship' : 'id',
          widget: { type: widget },
        }) as unknown as Property;

      it('an async single selector seeds its linked label from the record: the target relations', () => {
        expect(
          withFixturesCwd(() => getLinkedLabelRelations(relationProperty('many-to-one', 'async-search-select'))),
        ).to.deep.equal(['tenant']);
      });

      it('both many-to-many search selectors bind [selected] from the record: the target relations', () => {
        for (const widget of ['multiple-search-select', 'async-multiple-search-select']) {
          expect(
            withFixturesCwd(() => getLinkedLabelRelations(relationProperty('many-to-many', widget))),
            widget,
          ).to.deep.equal(['tenant']);
        }
      });

      it('widgets labelled from their full option list need no lookup', () => {
        for (const [type, widget] of [
          ['many-to-one', 'search-select'],
          ['many-to-one', 'select'],
          ['many-to-many', 'multiple-select'],
        ] as const) {
          expect(
            withFixturesCwd(() => getLinkedLabelRelations(relationProperty(type, widget))),
            widget,
          ).to.deep.equal([]);
        }
      });

      it('a flat target needs no lookup', () => {
        expect(
          withFixturesCwd(() =>
            getLinkedLabelRelations(relationProperty('many-to-one', 'async-search-select', 'iam/permission')),
          ),
        ).to.deep.equal([]);
      });
    });
  });

  // The generator's knowledge of which of a consumer's cardinality-one
  // relations point at a `table`-i18n target.
  describe('getI18nTableRelations', () => {
    it('a many-to-one relation into a table-i18n target with isI18n fields yields one entry', () => {
      const consumer = makeSchema('iam', 'widget-with-i18n-relations', [
        { name: 'id', type: 'id' },
        {
          name: 'sectionTableId',
          relationship: {
            aggregateName: 'IamSectionTable',
            avoidConstraint: false,
            field: 'sectionTable',
            modulePath: 'iam/section-table',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);

      const relations = withFixturesCwd(() => getI18nTableRelations(consumer));

      expect(relations).to.deep.equal([
        {
          i18nFieldNames: ['label'],
          i18nRelationLabel: 'sectionTableI18n',
          queryableI18nFieldNames: ['label'],
          relationField: 'sectionTable',
        },
      ]);
    });

    it('a one-to-one relation WITH field (BelongsTo) into a table-i18n target yields an entry', () => {
      const consumer = makeSchema('iam', 'widget-with-i18n-relations', [
        { name: 'id', type: 'id' },
        {
          name: 'primarySectionTableId',
          relationship: {
            aggregateName: 'IamSectionTable',
            avoidConstraint: false,
            field: 'primarySectionTable',
            modulePath: 'iam/section-table',
            type: 'one-to-one',
          },
          type: 'id',
        },
      ]);

      const relations = withFixturesCwd(() => getI18nTableRelations(consumer));

      expect(relations).to.deep.equal([
        {
          i18nFieldNames: ['label'],
          i18nRelationLabel: 'sectionTableI18n',
          queryableI18nFieldNames: ['label'],
          relationField: 'primarySectionTable',
        },
      ]);
    });

    it('a one-to-one relation WITHOUT field (inverse HasOne nav) is excluded — no owned FK column', () => {
      const consumer = makeSchema('iam', 'widget-with-i18n-relations', [
        { name: 'id', type: 'id' },
        {
          name: 'sectionTableDetail',
          relationship: {
            aggregateName: 'IamSectionTable',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/section-table',
            type: 'one-to-one',
          },
          type: 'relationship',
        },
      ]);

      expect(withFixturesCwd(() => getI18nTableRelations(consumer))).to.deep.equal([]);
    });

    it('a many-to-one relation into an embedded-i18n target yields nothing', () => {
      const consumer = makeSchema('iam', 'widget-with-i18n-relations', [
        { name: 'id', type: 'id' },
        {
          name: 'sectionId',
          relationship: {
            aggregateName: 'IamSection',
            avoidConstraint: false,
            field: 'section',
            modulePath: 'iam/section',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);

      expect(withFixturesCwd(() => getI18nTableRelations(consumer))).to.deep.equal([]);
    });

    it('a many-to-one relation into a target with no isI18n fields at all yields nothing', () => {
      const consumer = makeSchema('iam', 'widget-with-i18n-relations', [
        { name: 'id', type: 'id' },
        {
          name: 'tagId',
          relationship: {
            aggregateName: 'IamTag',
            avoidConstraint: false,
            field: 'tag',
            modulePath: 'iam/tag',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);

      expect(withFixturesCwd(() => getI18nTableRelations(consumer))).to.deep.equal([]);
    });

    it('one-to-many and many-to-many relations into a table-i18n target are excluded (non-goal)', () => {
      const consumer = makeSchema('iam', 'widget-with-i18n-relations', [
        { name: 'id', type: 'id' },
        {
          name: 'sectionTables',
          relationship: {
            aggregateName: 'IamSectionTable',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/section-table',
            type: 'one-to-many',
          },
          type: 'relationship',
        },
        {
          name: 'sectionTablesM2m',
          relationship: {
            aggregateName: 'IamSectionTable',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/section-table',
            singularName: 'sectionTable',
            type: 'many-to-many',
          },
          type: 'relationship',
        },
      ]);

      expect(withFixturesCwd(() => getI18nTableRelations(consumer))).to.deep.equal([]);
    });

    it('two qualifying relations into table-i18n targets yield two entries', () => {
      const consumer = makeSchema('iam', 'widget-with-i18n-relations', [
        { name: 'id', type: 'id' },
        {
          name: 'sectionTableId',
          relationship: {
            aggregateName: 'IamSectionTable',
            avoidConstraint: false,
            field: 'sectionTable',
            modulePath: 'iam/section-table',
            type: 'many-to-one',
          },
          type: 'id',
        },
        {
          name: 'primarySectionTableId',
          relationship: {
            aggregateName: 'IamSectionTable',
            avoidConstraint: false,
            field: 'primarySectionTable',
            modulePath: 'iam/section-table',
            type: 'one-to-one',
          },
          type: 'id',
        },
      ]);

      const relations = withFixturesCwd(() => getI18nTableRelations(consumer));

      expect(relations).to.deep.equal([
        {
          i18nFieldNames: ['label'],
          i18nRelationLabel: 'sectionTableI18n',
          queryableI18nFieldNames: ['label'],
          relationField: 'sectionTable',
        },
        {
          i18nFieldNames: ['label'],
          i18nRelationLabel: 'sectionTableI18n',
          queryableI18nFieldNames: ['label'],
          relationField: 'primarySectionTable',
        },
      ]);
    });

    // design D11: a `common/country`-shaped target (mirrors the real aggregate's five isI18n
    // fields) yields all five names in `queryableI18nFieldNames`, none of them masked.
    it('a common/country-shaped target yields all five queryable i18n field names', () => {
      const consumer = makeSchema('common', 'administrative-area-level-1', [
        { name: 'id', type: 'id' },
        {
          name: 'countryId',
          relationship: {
            aggregateName: 'CommonCountry',
            avoidConstraint: false,
            field: 'country',
            modulePath: 'common/country',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);

      const relations = withFixturesCwd(() => getI18nTableRelations(consumer));

      expect(relations).to.deep.equal([
        {
          i18nFieldNames: [
            'name',
            'slug',
            'administrativeAreaLevel1',
            'administrativeAreaLevel2',
            'administrativeAreaLevel3',
          ],
          i18nRelationLabel: 'countryI18n',
          queryableI18nFieldNames: [
            'name',
            'slug',
            'administrativeAreaLevel1',
            'administrativeAreaLevel2',
            'administrativeAreaLevel3',
          ],
          relationField: 'country',
        },
      ]);
    });

    // design D9/D11: a table-i18n target that declares a masked-on-read (`password`) isI18n
    // field keeps it in `i18nFieldNames` (the flatten copies every translated field) but excludes
    // it from `queryableI18nFieldNames` (the list the rewrite call receives).
    it('a masked-on-read isI18n field on the target is absent from queryableI18nFieldNames, present in i18nFieldNames', () => {
      const consumer = makeSchema('iam', 'widget-with-i18n-relations', [
        { name: 'id', type: 'id' },
        {
          name: 'i18nTableMaskedId',
          relationship: {
            aggregateName: 'IamI18nTableMasked',
            avoidConstraint: false,
            field: 'i18nTableMasked',
            modulePath: 'iam/i18n-table-masked',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);

      const relations = withFixturesCwd(() => getI18nTableRelations(consumer));

      expect(relations).to.deep.equal([
        {
          i18nFieldNames: ['label', 'secretPhrase'],
          i18nRelationLabel: 'i18NTableMaskedI18n',
          queryableI18nFieldNames: ['label'],
          relationField: 'i18NTableMasked',
        },
      ]);
    });
  });
});
