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
  getTargetDisplayFieldInfo,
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
        isTableI18nDisplayField: false,
        isTextDisplayField: true,
        name: 'label',
        searchTextName: 'labelI18nSearchText',
      });
    });

    // i18n-table-through-relations (T-182, D9): the mirror image of the
    // embedded case above — same fixture SHAPE (isI18n displayField), opposite
    // strategy, so `isTableI18nDisplayField` is the one that flips.
    it('target with table-strategy i18n displayField reports isTableI18nDisplayField: true, not embedded', () => {
      const info = withFixturesCwd(() => getTargetDisplayFieldInfo('iam/section-table'));

      expect(info).to.deep.equal({
        isEmbeddedI18n: false,
        isTableI18nDisplayField: true,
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
        isTableI18nDisplayField: false,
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
        isTableI18nDisplayField: false,
        isTextDisplayField: false,
        name: 'id',
        nonTextSqlTypeNoun: 'uuid',
      });
    });
  });

  // i18n-table-through-relations (T-182, design.md D8): the generator's knowledge of which of a
  // consumer's cardinality-one relations point at a `table`-i18n target.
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
          relationField: 'sectionTable',
        },
        {
          i18nFieldNames: ['label'],
          i18nRelationLabel: 'sectionTableI18n',
          relationField: 'primarySectionTable',
        },
      ]);
    });
  });
});
