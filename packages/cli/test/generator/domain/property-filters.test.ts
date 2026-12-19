import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.ts';

import {
  getCreateCommandProperties,
  getColumnFilterType,
  getEnumProperties,
  getFormDetailFieldsProperties,
  getFormDetailFieldsPropertiesForTab,
  getFormGroupFieldsProperties,
  getFormTabs,
  getI18nProperties,
  getIndexesProperties,
  getInitialFormTabId,
  getManyToManyRelationshipProperties,
  getMixedFormTabIds,
  getQueryableI18nFieldNames,
  getRelationTabId,
  getTabsFromProperties,
  getTraversableInTenantScopeRelations,
  getValueObjectsProperties,
  getWithRelationshipManyToOneProperties,
  getWithRelationshipOneToOneWithoutFieldProperties,
  hasCompositePrimaryKeys,
  hasEnumProperties,
  hasFormTabsProperties,
  hasRowActions,
  hasI18nProperties,
  isAllowFile,
  isFormComponentEmitted,
  isReadOnlyDetail,
  isOperationExcluded,
  singleLine,
  uuid,
} from '../../../src/generator/domain/property-filters.ts';
import { buildFieldSchemaEntries } from '../../../src/generator/domain/property-mappers.ts';

function makeProperty(overrides: Partial<Property> = {}): Property {
  return { name: 'test', type: 'varchar', ...overrides };
}

const fixtureProperties: Property[] = [
  makeProperty({
    autoIncrement: true,
    name: 'id',
    primaryKey: true,
    type: 'id',
  }),
  makeProperty({ length: 255, name: 'name', type: 'varchar' }),
  makeProperty({ name: 'email', nullable: true, type: 'varchar' }),
  makeProperty({
    enumOptions: ['ACTIVE', 'INACTIVE'],
    name: 'status',
    type: 'enum',
  }),
  makeProperty({
    name: 'categoryId',
    relationship: {
      aggregateName: 'Category',
      avoidConstraint: false,
      field: 'categoryId',
      modulePath: 'app/category',
      type: 'many-to-one',
    },
    type: 'id',
  }),
  makeProperty({
    name: 'tags',
    relationship: {
      aggregateName: 'Tag',
      avoidConstraint: false,
      field: '',
      modulePath: 'app/tag',
      singularName: 'tag',
      type: 'many-to-many',
    },
    type: 'relationship',
  }),
  makeProperty({
    name: 'profile',
    relationship: {
      aggregateName: 'Profile',
      avoidConstraint: false,
      field: '',
      modulePath: 'app/profile',
      type: 'one-to-one',
    },
    type: 'relationship',
  }),
  makeProperty({ isI18n: true, name: 'description', type: 'varchar' }),
];

describe('property-filters', () => {
  describe('hasEnumProperties', () => {
    it('returns true when enum property exists', () => {
      expect(hasEnumProperties(fixtureProperties)).to.be.true;
    });

    it('returns false when no enum property exists', () => {
      const props = [makeProperty({ name: 'name', type: 'varchar' })];
      expect(hasEnumProperties(props)).to.be.false;
    });
  });

  describe('getEnumProperties', () => {
    it('returns only enum properties', () => {
      const result = getEnumProperties(fixtureProperties);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('status');
    });
  });

  describe('hasI18nProperties', () => {
    it('returns true when i18n property exists', () => {
      expect(hasI18nProperties(fixtureProperties)).to.be.true;
    });

    it('returns false when no i18n property exists', () => {
      const props = [makeProperty({ name: 'name', type: 'varchar' })];
      expect(hasI18nProperties(props)).to.be.false;
    });
  });

  describe('getI18nProperties', () => {
    it('returns only i18n properties', () => {
      const result = getI18nProperties(fixtureProperties);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('description');
    });
  });

  // design D11 (i18n-table-search-and-sort): the queryable translated field list a `table`-i18n
  // read handler passes to `rewriteI18nFieldReferences` — `getI18nProperties` minus masked-on-read
  // types. `getI18nTableRelations` calls this SAME helper for a relation's target, so the two lists
  // (root and relation) cannot drift apart.
  describe('getQueryableI18nFieldNames', () => {
    it('returns the camel-cased names of every isI18n property', () => {
      const props: Property[] = [
        makeProperty({ isI18n: true, name: 'name', type: 'varchar' }),
        makeProperty({ isI18n: true, name: 'slug', type: 'varchar' }),
        makeProperty({ name: 'iso3166Alpha2', type: 'varchar' }),
      ];

      expect(getQueryableI18nFieldNames(props)).to.deep.equal(['name', 'slug']);
    });

    it('excludes a masked-on-read isI18n property (password) but keeps a plain one', () => {
      const props: Property[] = [
        makeProperty({ isI18n: true, name: 'label', type: 'varchar' }),
        makeProperty({ isI18n: true, name: 'secretPhrase', type: 'password' }),
      ];

      expect(getQueryableI18nFieldNames(props)).to.deep.equal(['label']);
    });

    it('excludes masked-on-read isI18n properties of type secret and encrypted too', () => {
      const props: Property[] = [
        makeProperty({ isI18n: true, name: 'apiKey', type: 'secret' }),
        makeProperty({ isI18n: true, name: 'cipherText', type: 'encrypted' }),
      ];

      expect(getQueryableI18nFieldNames(props)).to.deep.equal([]);
    });

    it('returns an empty array when there are no isI18n properties', () => {
      const props: Property[] = [makeProperty({ name: 'name', type: 'varchar' })];
      expect(getQueryableI18nFieldNames(props)).to.deep.equal([]);
    });
  });

  describe('getIndexesProperties', () => {
    // table-strategy i18n fields (name/slug) are never columns on the base
    // table — they live exclusively on the `<agg>_i18n` companion table
    // (i18n-table-schema-template contract). A base-table index built from
    // this property list must never reference a column that doesn't exist
    // on that table, or the emitted Drizzle schema fails to compile.
    it('excludes isI18n properties even when they declare an index', () => {
      const props = [
        makeProperty({
          index: 'index',
          name: 'iso3166Alpha2',
          type: 'varchar',
        }),
        makeProperty({
          index: 'index',
          isI18n: true,
          name: 'name',
          type: 'varchar',
        }),
        makeProperty({
          index: 'unique',
          isI18n: true,
          name: 'slug',
          type: 'varchar',
        }),
      ];
      const result = getIndexesProperties(props);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('iso3166Alpha2');
    });

    it('returns non-i18n indexed properties unfiltered otherwise', () => {
      const props = [
        makeProperty({
          index: 'index',
          name: 'iso3166Alpha2',
          type: 'varchar',
        }),
        makeProperty({ name: 'prefix', type: 'varchar' }),
      ];
      const result = getIndexesProperties(props);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('iso3166Alpha2');
    });
  });

  describe('hasCompositePrimaryKeys', () => {
    it('returns false when only one primary key', () => {
      expect(hasCompositePrimaryKeys(fixtureProperties)).to.be.false;
    });

    it('returns true when multiple primary keys', () => {
      const props = [
        makeProperty({ name: 'id1', primaryKey: true, type: 'id' }),
        makeProperty({ name: 'id2', primaryKey: true, type: 'id' }),
      ];
      expect(hasCompositePrimaryKeys(props)).to.be.true;
    });
  });

  describe('getManyToManyRelationshipProperties', () => {
    it('returns many-to-many relationship properties', () => {
      const result = getManyToManyRelationshipProperties(fixtureProperties);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('tags');
    });
  });

  describe('getWithRelationshipManyToOneProperties', () => {
    it('returns many-to-one relationship properties', () => {
      const result = getWithRelationshipManyToOneProperties(fixtureProperties);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('categoryId');
    });
  });

  describe('getWithRelationshipOneToOneWithoutFieldProperties', () => {
    it('returns one-to-one without field properties', () => {
      const result =
        getWithRelationshipOneToOneWithoutFieldProperties(fixtureProperties);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('profile');
    });
  });

  describe('getCreateCommandProperties', () => {
    it('excludes timestamps, one-to-many, one-to-one without field', () => {
      const props: Property[] = [
        makeProperty({ name: 'id', primaryKey: true, type: 'id' }),
        makeProperty({ name: 'name', type: 'varchar' }),
        makeProperty({ name: 'createdAt', type: 'timestamp' }),
        makeProperty({
          name: 'items',
          relationship: {
            aggregateName: 'Item',
            avoidConstraint: false,
            field: '',
            modulePath: 'app/item',
            type: 'one-to-many',
          },
          type: 'relationship',
        }),
      ];
      const result = getCreateCommandProperties(props);
      const names = result.map((p: Property) => p.name);
      expect(names).to.include('id');
      expect(names).to.include('name');
      expect(names).to.not.include('createdAt');
      expect(names).to.not.include('items');
    });
  });

  describe('getValueObjectsProperties', () => {
    it('returns all non-one-to-many and non-one-to-one-without-field columns', () => {
      const result = getValueObjectsProperties(fixtureProperties);
      // Excludes: tags (m2m stays), profile (1:1 without field excluded), items (1:m excluded)
      const names = result.map((p) => p.name);
      expect(names).to.not.include('profile');
      expect(names).to.include('id');
      expect(names).to.include('name');
      expect(names).to.include('categoryId');
    });
  });

  describe('singleLine', () => {
    it('replaces newlines and collapses whitespace', () => {
      expect(singleLine('hello\n world')).to.equal('hello world');
    });

    it('collapses multiple spaces', () => {
      expect(singleLine('hello   world')).to.equal('hello world');
    });

    it('trims leading and trailing whitespace', () => {
      expect(singleLine('  hello  ')).to.equal('hello');
    });
  });

  describe('uuid', () => {
    it('returns a valid UUID v4 string', () => {
      const result = uuid();
      expect(result).to.match(
        /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i,
      );
    });

    it('generates unique values', () => {
      const a = uuid();
      const b = uuid();
      expect(a).to.not.equal(b);
    });
  });

  describe('SPEC-12 form tab/sort/hidden helpers', () => {
    const tabFixture: Property[] = [
      makeProperty({
        name: 'name',
        type: 'varchar',
        widget: {
          detailSort: 2,
          property: {} as Property,
          tab: 'personal-data',
          type: 'select',
        },
      }),
      makeProperty({
        name: 'email',
        type: 'varchar',
        widget: {
          detailSort: 1,
          property: {} as Property,
          tab: 'personal-data',
          type: 'select',
        },
      }),
      makeProperty({
        name: 'password',
        type: 'password',
        widget: {
          isDetailHidden: true,
          property: {} as Property,
          tab: 'security',
          type: 'select',
        },
      }),
      makeProperty({
        name: 'role',
        type: 'enum',
        widget: { property: {} as Property, tab: 'security', type: 'select' },
      }),
      makeProperty({ name: 'untabbed', type: 'varchar' }),
    ];

    describe('getFormDetailFieldsProperties (existing — sort+hidden)', () => {
      it('excludes isDetailHidden fields', () => {
        const result = getFormDetailFieldsProperties(tabFixture);
        expect(result.map((p) => p.name)).to.not.include('password');
      });

      it('sorts by detailSort ascending with Infinity default at the tail', () => {
        const props: Property[] = [
          makeProperty({
            name: 'a',
            type: 'varchar',
            widget: { detailSort: 3, property: {} as Property, type: 'select' },
          }),
          makeProperty({ name: 'b', type: 'varchar' }),
          makeProperty({
            name: 'c',
            type: 'varchar',
            widget: { detailSort: 1, property: {} as Property, type: 'select' },
          }),
          makeProperty({ name: 'd', type: 'varchar' }),
        ];
        const result = getFormDetailFieldsProperties(props);
        expect(result.map((p) => p.name)).to.deep.equal(['c', 'a', 'b', 'd']);
      });
    });

    describe('getFormDetailFieldsProperties — readOnly exclusion (non-editable-field-codegen)', () => {
      it('excludes a readOnly property from the RENDER pass', () => {
        const props: Property[] = [
          makeProperty({ name: 'name', nullable: false, type: 'varchar' }),
          makeProperty({
            enumOptions: ['PENDING', 'DONE'],
            name: 'status',
            nullable: false,
            readOnly: true,
            type: 'enum',
          }),
        ];
        expect(getFormDetailFieldsProperties(props).map((p) => p.name)).to.deep.equal(['name']);
      });

      it('computes a visible field count of 4 for 7 form-eligible properties of which 3 are readOnly', () => {
        const props: Property[] = [
          makeProperty({ name: 'a', type: 'varchar' }),
          makeProperty({ name: 'b', type: 'varchar' }),
          makeProperty({ name: 'c', type: 'varchar' }),
          makeProperty({ name: 'd', type: 'varchar' }),
          makeProperty({ name: 'e', readOnly: true, type: 'varchar' }),
          makeProperty({ name: 'f', readOnly: true, type: 'varchar' }),
          makeProperty({ name: 'g', readOnly: true, type: 'varchar' }),
        ];
        expect(getFormDetailFieldsProperties(props)).to.have.lengthOf(4);
      });

      it('does NOT exclude a createOnly property from the RENDER pass (add-create-only-property-semantics)', () => {
        const props: Property[] = [
          makeProperty({ name: 'name', nullable: false, type: 'varchar' }),
          makeProperty({
            createOnly: true,
            length: 36,
            name: 'code',
            nullable: false,
            type: 'varchar',
          }),
        ];
        expect(getFormDetailFieldsProperties(props).map((p) => p.name)).to.deep.equal(['name', 'code']);
      });
    });

    describe('getFormGroupFieldsProperties — readOnly exclusion (non-editable-field-codegen)', () => {
      it('excludes a readOnly property from the MODEL pass (type, default and validators all derive from this list)', () => {
        const props: Property[] = [
          makeProperty({ length: 36, name: 'code', nullable: false, readOnly: true, type: 'varchar' }),
          makeProperty({ name: 'name', nullable: false, type: 'varchar' }),
        ];
        expect(getFormGroupFieldsProperties(props).map((p) => p.name)).to.deep.equal(['name']);
      });

      it('keeps a non-readOnly property in the MODEL pass', () => {
        const props: Property[] = [makeProperty({ name: 'name', nullable: false, type: 'varchar' })];
        expect(getFormGroupFieldsProperties(props).map((p) => p.name)).to.deep.equal(['name']);
      });

      it('does NOT exclude a createOnly property from the MODEL pass (add-create-only-property-semantics)', () => {
        const props: Property[] = [
          makeProperty({ createOnly: true, length: 36, name: 'code', nullable: false, type: 'varchar' }),
          makeProperty({ name: 'name', nullable: false, type: 'varchar' }),
        ];
        expect(getFormGroupFieldsProperties(props).map((p) => p.name)).to.deep.equal(['code', 'name']);
      });
    });

    describe('getFormDetailFieldsPropertiesForTab', () => {
      it('returns only fields whose widget.tab matches', () => {
        const result = getFormDetailFieldsPropertiesForTab(
          tabFixture,
          'personal-data',
        );
        expect(result.map((p) => p.name)).to.deep.equal(['email', 'name']);
      });

      it('respects isDetailHidden when filtering by tab', () => {
        const result = getFormDetailFieldsPropertiesForTab(
          tabFixture,
          'security',
        );
        expect(result.map((p) => p.name)).to.deep.equal(['role']);
      });

      it('is case-sensitive on tab id', () => {
        const props: Property[] = [
          makeProperty({
            name: 'a',
            type: 'varchar',
            widget: {
              property: {} as Property,
              tab: 'personal-data',
              type: 'select',
            },
          }),
          makeProperty({
            name: 'b',
            type: 'varchar',
            widget: {
              property: {} as Property,
              tab: 'PersonalData',
              type: 'select',
            },
          }),
        ];
        expect(
          getFormDetailFieldsPropertiesForTab(props, 'personal-data').map(
            (p) => p.name,
          ),
        ).to.deep.equal(['a']);
        expect(
          getFormDetailFieldsPropertiesForTab(props, 'PersonalData').map(
            (p) => p.name,
          ),
        ).to.deep.equal(['b']);
      });

      it('returns empty array when no field matches', () => {
        expect(
          getFormDetailFieldsPropertiesForTab(tabFixture, 'nonexistent'),
        ).to.deep.equal([]);
      });
    });

    describe('getTabsFromProperties', () => {
      it('returns ordered unique tab ids by first-appearance order', () => {
        expect(getTabsFromProperties(tabFixture)).to.deep.equal([
          'personal-data',
          'security',
        ]);
      });

      it('returns empty array when no field declares widget.tab', () => {
        const props: Property[] = [
          makeProperty({ name: 'a', type: 'varchar' }),
          makeProperty({
            name: 'b',
            type: 'varchar',
            widget: { property: {} as Property, type: 'select' },
          }),
        ];
        expect(getTabsFromProperties(props)).to.deep.equal([]);
      });

      it('preserves first-appearance order across reused tabs', () => {
        const props: Property[] = [
          makeProperty({
            name: 'a',
            type: 'varchar',
            widget: { property: {} as Property, tab: 'one', type: 'select' },
          }),
          makeProperty({
            name: 'b',
            type: 'varchar',
            widget: { property: {} as Property, tab: 'two', type: 'select' },
          }),
          makeProperty({
            name: 'c',
            type: 'varchar',
            widget: { property: {} as Property, tab: 'one', type: 'select' },
          }),
          makeProperty({
            name: 'd',
            type: 'varchar',
            widget: { property: {} as Property, tab: 'three', type: 'select' },
          }),
        ];
        expect(getTabsFromProperties(props)).to.deep.equal([
          'one',
          'two',
          'three',
        ]);
      });

      it('excludes tabs whose only fields are hidden', () => {
        const props: Property[] = [
          makeProperty({
            name: 'a',
            type: 'varchar',
            widget: {
              isDetailHidden: true,
              property: {} as Property,
              tab: 'audit',
              type: 'select',
            },
          }),
          makeProperty({
            name: 'b',
            type: 'varchar',
            widget: { property: {} as Property, tab: 'main', type: 'select' },
          }),
        ];
        expect(getTabsFromProperties(props)).to.deep.equal(['main']);
      });

      it('treats empty-string tab as no tab', () => {
        const props: Property[] = [
          makeProperty({
            name: 'a',
            type: 'varchar',
            widget: { property: {} as Property, tab: '', type: 'select' },
          }),
        ];
        expect(getTabsFromProperties(props)).to.deep.equal([]);
      });
    });

    describe('hasFormTabsProperties', () => {
      it('returns true when at least one visible field declares a non-empty tab', () => {
        expect(hasFormTabsProperties(tabFixture)).to.be.true;
      });

      it('returns false when no field declares widget.tab', () => {
        const props: Property[] = [
          makeProperty({ name: 'a', type: 'varchar' }),
        ];
        expect(hasFormTabsProperties(props)).to.be.false;
      });

      it('returns false when the only tab-bearing field is hidden', () => {
        const props: Property[] = [
          makeProperty({
            name: 'a',
            type: 'varchar',
            widget: {
              isDetailHidden: true,
              property: {} as Property,
              tab: 'audit',
              type: 'select',
            },
          }),
        ];
        expect(hasFormTabsProperties(props)).to.be.false;
      });
    });
  });

  describe('isAllowFile', () => {
    // Real iam/user excludedFiles entries used as fixtures
    const iamUserExcludedFiles = [
      'src/app/domains/admin/bounded-contexts/iam/user/features/user-detail.component.ts',
      'src/app/domains/admin/bounded-contexts/iam/user/features/user-list-actions-cell.component.ts',
      'src/app/domains/admin/bounded-contexts/iam/user/user.columns.ts',
    ];

    it('returns true when excludedFiles is undefined', () => {
      expect(isAllowFile('user-detail.component.ts')).to.be.true;
    });

    it('returns true when excludedFiles is empty', () => {
      expect(isAllowFile('user-detail.component.ts', [])).to.be.true;
    });

    it('returns false when bare name matches a full path entry (user-detail.component.ts)', () => {
      expect(isAllowFile('user-detail.component.ts', iamUserExcludedFiles)).to
        .be.false;
    });

    it('returns false when bare name matches a full path entry (user.columns.ts)', () => {
      expect(isAllowFile('user.columns.ts', iamUserExcludedFiles)).to.be.false;
    });

    it('returns true when bare name is not in excludedFiles', () => {
      expect(isAllowFile('user-list.component.ts', iamUserExcludedFiles)).to.be
        .true;
    });

    it('returns true for a name that is a textual suffix of another entry but NOT the file (suffix false-positive guard)', () => {
      // Only 'user-list.component.ts' is excluded, NOT 'list.component.ts'
      const excludedWithList = [
        'src/app/domains/admin/bounded-contexts/iam/user/features/user-list.component.ts',
      ];
      expect(isAllowFile('list.component.ts', excludedWithList)).to.be.true;
    });
  });

  describe('isOperationExcluded (add-excluded-operation-layers)', () => {
    describe('with a layer', () => {
      it('answers true for every layer the operation has when it is a plain string', () => {
        const schema = { excludedOperations: ['create'] };

        expect(isOperationExcluded(schema, 'create', 'api')).to.be.true;
        expect(isOperationExcluded(schema, 'create', 'rest')).to.be.true;
        expect(isOperationExcluded(schema, 'create', 'graphql')).to.be.true;
        expect(isOperationExcluded(schema, 'create', 'app')).to.be.true;
        expect(isOperationExcluded(schema, 'create', 'ui')).to.be.true;
      });

      it('answers true only for the layers a qualified entry lists', () => {
        const schema = { excludedOperations: [{ layers: ['api', 'ui'] as ('api' | 'ui')[], operation: 'create' }] };

        expect(isOperationExcluded(schema, 'create', 'api')).to.be.true;
        expect(isOperationExcluded(schema, 'create', 'ui')).to.be.true;
        expect(isOperationExcluded(schema, 'create', 'app')).to.be.false;
      });

      it('answers false for an operation the schema does not list', () => {
        expect(isOperationExcluded({ excludedOperations: ['create'] }, 'updateById', 'ui')).to.be.false;
        expect(isOperationExcluded({}, 'create', 'ui')).to.be.false;
      });

      it('answers false for a layer the plain-string operation does not have', () => {
        expect(isOperationExcluded({ excludedOperations: ['count'] }, 'count', 'ui')).to.be.false;
      });

      it('follows a swapped declared list on a copy of the schema', () => {
        const schema = { excludedOperations: ['create'] };
        const copy = { ...schema, excludedOperations: [{ layers: ['app' as const], operation: 'create' }] };

        expect(isOperationExcluded(copy, 'create', 'app')).to.be.true;
        expect(isOperationExcluded(copy, 'create', 'ui')).to.be.false;
      });
    });

    describe('without a layer (excluded from every layer the operation has)', () => {
      it('answers true for a plain string', () => {
        expect(isOperationExcluded({ excludedOperations: ['create'] }, 'create')).to.be.true;
      });

      it('answers false when a qualified entry leaves a layer emitted', () => {
        const schema = { excludedOperations: [{ layers: ['api', 'ui'] as ('api' | 'ui')[], operation: 'create' }] };

        expect(isOperationExcluded(schema, 'create')).to.be.false;
      });

      it('answers true when a qualified entry lists every layer', () => {
        const schema = {
          excludedOperations: [{ layers: ['api', 'app', 'ui'] as ('api' | 'app' | 'ui')[], operation: 'create' }],
        };

        expect(isOperationExcluded(schema, 'create')).to.be.true;
      });

      it('answers true when two entries together cover every layer', () => {
        const schema = {
          excludedOperations: [
            { layers: ['api'] as 'api'[], operation: 'upsert' },
            { layers: ['app'] as 'app'[], operation: 'upsert' },
          ],
        };

        expect(isOperationExcluded(schema, 'upsert')).to.be.true;
      });

      it('answers false for an operation whose frontend layer alone is excluded, now that it has backend layers', () => {
        const schema = { excludedOperations: [{ layers: ['ui'] as 'ui'[], operation: 'updateById' }] };

        expect(isOperationExcluded(schema, 'updateById')).to.be.false;
      });

      it('answers true for a plain read operation', () => {
        expect(isOperationExcluded({ excludedOperations: ['find'] }, 'find')).to.be.true;
      });

      it('answers false for a read operation excluded only from its transports', () => {
        const schema = { excludedOperations: [{ layers: ['api'] as 'api'[], operation: 'paginate' }] };

        expect(isOperationExcluded(schema, 'paginate')).to.be.false;
      });

      it('answers false for an operation the schema does not list', () => {
        expect(isOperationExcluded({ excludedOperations: ['create'] }, 'delete')).to.be.false;
        expect(isOperationExcluded({}, 'create')).to.be.false;
      });
    });
  });

  // harden-generator-emission-contract, section 5 follow-up #7 amendment:
  // the ONE shared predicate both `front.handler.ts` (file emitter) and
  // `features/index.ts.eta` (barrel) must consume, so the two can no longer
  // disagree about whether `<mod>-form.component.ts` is emitted.
  describe('isFormComponentEmitted', () => {
    it('returns true for a plain view-mode module with no exclusions', () => {
      expect(
        isFormComponentEmitted({ moduleName: 'user' }),
      ).to.be.true;
    });

    it('returns true for a dialog-mode module with no excludedOperations', () => {
      expect(
        isFormComponentEmitted({
          front: { detailMode: 'dialog' },
          moduleName: 'tag',
        }),
      ).to.be.true;
    });

    it('returns true when ONLY create is excluded in dialog mode (updateById still opens the dialog)', () => {
      expect(
        isFormComponentEmitted({
          excludedOperations: ['create'],
          front: { detailMode: 'dialog' },
          moduleName: 'tag',
        }),
      ).to.be.true;
    });

    it('returns true when ONLY updateById is excluded in dialog mode (create still opens the dialog)', () => {
      expect(
        isFormComponentEmitted({
          excludedOperations: ['updateById'],
          front: { detailMode: 'dialog' },
          moduleName: 'tag',
        }),
      ).to.be.true;
    });

    it('returns false when BOTH create AND updateById are excluded in dialog mode — no affordance left to open the form', () => {
      expect(
        isFormComponentEmitted({
          excludedOperations: ['create', 'updateById'],
          front: { detailMode: 'dialog' },
          moduleName: 'access-token',
        }),
      ).to.be.false;
    });

    it('returns true when BOTH create AND updateById are excluded but detailMode is NOT dialog (view mode always keeps its own form route)', () => {
      expect(
        isFormComponentEmitted({
          excludedOperations: ['create', 'updateById'],
          moduleName: 'access-token',
        }),
      ).to.be.true;
    });

    it('returns false in dialog mode when create is excluded from the ui layer and updateById is excluded', () => {
      expect(
        isFormComponentEmitted({
          excludedOperations: [{ layers: ['api', 'ui'], operation: 'create' }, 'updateById'],
          front: { detailMode: 'dialog' },
          moduleName: 'user',
        }),
      ).to.be.false;
    });

    it('returns true in dialog mode when create keeps its ui layer, whatever else is excluded', () => {
      expect(
        isFormComponentEmitted({
          excludedOperations: [{ layers: ['api', 'app'], operation: 'create' }, 'updateById'],
          front: { detailMode: 'dialog' },
          moduleName: 'user',
        }),
      ).to.be.true;
    });

    it('returns false when the module declares the form file in its own excludedFiles, regardless of mode', () => {
      expect(
        isFormComponentEmitted({
          excludedFiles: [
            'src/app/domains/admin/bounded-contexts/iam/user/features/user-form.component.ts',
          ],
          moduleName: 'user',
        }),
      ).to.be.false;
    });
  });

  describe('getTraversableInTenantScopeRelations', () => {
    const fkSide = (name: string, field: string, traversable?: boolean): Property =>
      makeProperty({
        name,
        relationship: {
          aggregateName: 'Target',
          avoidConstraint: false,
          field,
          modulePath: 'app/target',
          type: 'many-to-one',
          ...(traversable === undefined ? {} : { traversableInTenantScope: traversable }),
        },
        type: 'id',
      });

    const navigationSide = (name: string, traversable?: boolean): Property =>
      makeProperty({
        name,
        relationship: {
          aggregateName: 'Child',
          avoidConstraint: false,
          field: 'parentId',
          modulePath: 'app/child',
          type: 'one-to-many',
          ...(traversable === undefined ? {} : { traversableInTenantScope: traversable }),
        },
        type: 'relationship',
      });

    const properties: Property[] = [
      makeProperty({ name: 'id', primaryKey: true, type: 'id' }),
      fkSide('tenantId', 'tenant', true),
      fkSide('businessPartnerId', 'businessPartner', true),
      fkSide('accountId', 'account', false),
      fkSide('countryId', 'country'),
      navigationSide('payment-methods', true),
      navigationSide('notes'),
    ];

    it('returns the names of the relationships declared traversable, FK side and navigation side', () => {
      expect(getTraversableInTenantScopeRelations(properties)).to.deep.equal([
        'tenant',
        'businessPartner',
        'paymentMethods',
      ]);
    });

    it('names an FK relationship without relationship.field after the property minus its Id suffix', () => {
      expect(
        getTraversableInTenantScopeRelations([fkSide('legalEntityId', '', true)]),
      ).to.deep.equal(['legalEntity']);
    });

    it('returns every name as a relation entry of buildFieldSchemaEntries for the same properties', () => {
      const relationEntries = buildFieldSchemaEntries(properties)
        .filter((entry) => entry.kind === 'relation')
        .map((entry) => entry.name);

      const names = getTraversableInTenantScopeRelations(properties);

      expect(names).to.not.be.empty;
      for (const name of names) expect(relationEntries).to.include(name);
    });

    it('returns [] when no relationship declares traversableInTenantScope', () => {
      expect(
        getTraversableInTenantScopeRelations([
          makeProperty({ name: 'id', type: 'id' }),
          fkSide('accountId', 'account', false),
          fkSide('countryId', 'country'),
        ]),
      ).to.deep.equal([]);
    });
  });

describe('form tabs with relation sections (widget.tab on GEM / GSME)', () => {
  const widget = (extra: Record<string, unknown>) =>
    ({ property: {} as Property, ...extra }) as Property['widget'];

  const gem = (name: string, tab?: string, detailSort?: number) =>
    makeProperty({
      name,
      relationship: {
        aggregateName: 'Child',
        avoidConstraint: false,
        field: '',
        modulePath: 'app/child',
        type: 'one-to-many',
      },
      type: 'relationship',
      widget: widget({ detailSort, tab, type: 'grid-elements-manager' }),
    });

  const gsme = (name: string, tab?: string, detailSort?: number) =>
    makeProperty({
      name,
      relationship: {
        aggregateName: 'Other',
        avoidConstraint: false,
        field: '',
        modulePath: 'app/other',
        type: 'many-to-many',
      },
      type: 'relationship',
      widget: widget({
        detailSort,
        tab,
        type: 'grid-select-multiple-elements',
      }),
    });

  const field = (name: string, tab?: string, detailSort?: number) =>
    makeProperty({
      name,
      type: 'varchar',
      widget: widget({ detailSort, tab, type: undefined }),
    });

  const mixedFixture: Property[] = [
    gsme('members', 'members', 4),
    field('name', 'detail', 1),
    field('code', 'detail', 2),
    gem('contacts', 'contacts', 3),
  ];

  describe('getFormTabs', () => {
    it('marks field tabs and relation tabs, in detailSort first-appearance order', () => {
      expect(getFormTabs(mixedFixture)).to.deep.equal([
        { id: 'detail', kind: 'fields' },
        { id: 'contacts', kind: 'relations' },
        { id: 'members', kind: 'relations' },
      ]);
    });

    it('classifies a tab that holds fields AND a relation as a fields tab', () => {
      const props = [field('name', 'general', 1), gsme('members', 'general', 2)];
      expect(getFormTabs(props)).to.deep.equal([
        { id: 'general', kind: 'fields' },
      ]);
    });

    it('drops relation tabs when asked for the embed view', () => {
      expect(
        getFormTabs(mixedFixture, { embed: true }).map((t) => t.id),
      ).to.deep.equal(['detail']);
    });

    it('keeps getTabsFromProperties as the plain id list of every tab', () => {
      expect(getTabsFromProperties(mixedFixture)).to.deep.equal([
        'detail',
        'contacts',
        'members',
      ]);
    });
  });

  describe('hasFormTabsProperties with the embed option', () => {
    it('is false for embed when only relation tabs exist', () => {
      const props = [gem('contacts', 'contacts', 1), field('name')];
      expect(hasFormTabsProperties(props)).to.equal(true);
      expect(hasFormTabsProperties(props, { embed: true })).to.equal(false);
    });
  });

  describe('getInitialFormTabId', () => {
    it('is the first tab that has fields, not index 0', () => {
      const props = [
        gem('contacts', 'contacts', 1),
        field('name', 'detail', 2),
      ];
      expect(getInitialFormTabId(props)).to.equal('detail');
    });

    it('falls back to the first tab when no tab has fields', () => {
      expect(getInitialFormTabId([gem('contacts', 'contacts', 1)])).to.equal(
        'contacts',
      );
    });
  });

  describe('getRelationTabId', () => {
    it('returns the tab id of a relation that sits in a relation tab', () => {
      expect(getRelationTabId(mixedFixture, mixedFixture[3])).to.equal(
        'contacts',
      );
    });

    it('returns undefined for a relation without widget.tab', () => {
      const props = [field('name', 'detail', 1), gem('contacts')];
      expect(getRelationTabId(props, props[1])).to.equal(undefined);
    });

    it('returns undefined for a relation that shares a tab with fields', () => {
      const props = [field('name', 'general', 1), gsme('members', 'general', 2)];
      expect(getRelationTabId(props, props[1])).to.equal(undefined);
    });
  });

  describe('getMixedFormTabIds', () => {
    it('lists tabs that hold both fields and relations', () => {
      const props = [
        field('name', 'general', 1),
        gsme('members', 'general', 2),
        gem('contacts', 'contacts', 3),
      ];
      expect(getMixedFormTabIds(props)).to.deep.equal(['general']);
    });

    it('is empty when every tab is homogeneous', () => {
      expect(getMixedFormTabIds(mixedFixture)).to.deep.equal([]);
    });
  });
});
});

describe('getColumnFilterType', () => {
  const arrayOf = (type: Property['type'], enumOptions?: string[]): Property =>
    makeProperty({ arrayOptions: { enumOptions, type }, type: 'array' });

  const table: Array<[string, Property, null | string]> = [
    ['varchar', makeProperty({ type: 'varchar' }), 'text'],
    ['char', makeProperty({ type: 'char' }), 'text'],
    ['text', makeProperty({ type: 'text' }), 'text'],
    ['int', makeProperty({ type: 'int' }), 'number'],
    ['smallint', makeProperty({ type: 'smallint' }), 'number'],
    ['bigint', makeProperty({ type: 'bigint' }), 'number'],
    ['decimal', makeProperty({ type: 'decimal' }), 'number'],
    ['float', makeProperty({ type: 'float' }), 'number'],
    ['date', makeProperty({ type: 'date' }), 'date'],
    ['dateTime', makeProperty({ type: 'dateTime' }), 'dateTime'],
    ['boolean', makeProperty({ type: 'boolean' }), 'boolean'],
    ['enum', makeProperty({ enumOptions: ['A', 'B'], type: 'enum' }), 'enum'],
    ['array of enum', arrayOf('enum', ['A', 'B']), 'enumArray'],
    ['array of varchar', arrayOf('varchar'), 'textArray'],
    ['array of id', arrayOf('id'), null],
    ['array of int', arrayOf('int'), null],
    ['array of text', arrayOf('text'), null],
    ['json', makeProperty({ type: 'json' }), null],
    ['jsonb', makeProperty({ type: 'jsonb' }), null],
    ['blob', makeProperty({ type: 'blob' }), null],
    ['timestamp', makeProperty({ type: 'timestamp' }), null],
    ['password', makeProperty({ type: 'password' }), null],
    ['secret', makeProperty({ type: 'secret' }), null],
    ['encrypted', makeProperty({ type: 'encrypted' }), null],
    ['id', makeProperty({ type: 'id' }), null],
  ];

  for (const [label, property, expected] of table) {
    it(`maps ${label} to ${String(expected)}`, () => {
      expect(getColumnFilterType(property)).to.equal(expected);
    });
  }
});

describe('isReadOnlyDetail', () => {
  const READ_ONLY = ['create', 'createBatch', 'update', 'updateById'];

  it('is false for a module with no exclusions', () => {
    expect(isReadOnlyDetail({ moduleName: 'user' })).to.be.false;
  });

  it('is true when every write operation of the ui layer is excluded and findById is not', () => {
    expect(isReadOnlyDetail({ excludedOperations: READ_ONLY, moduleName: 'data-change' })).to.be.true;
  });

  for (const kept of READ_ONLY) {
    it(`is false when ${kept} stays available in the ui layer`, () => {
      expect(
        isReadOnlyDetail({
          excludedOperations: READ_ONLY.filter((operation) => operation !== kept),
          moduleName: 'data-change',
        }),
      ).to.be.false;
    });
  }

  it('is false when a write operation is excluded on a layer other than ui', () => {
    expect(
      isReadOnlyDetail({
        excludedOperations: [{ layers: ['rest'], operation: 'create' }, 'createBatch', 'update', 'updateById'],
        moduleName: 'data-change',
      }),
    ).to.be.false;
  });

  it('is false when findById is excluded from ui (there is no detail to show)', () => {
    expect(
      isReadOnlyDetail({ excludedOperations: [...READ_ONLY, 'findById'], moduleName: 'data-change' }),
    ).to.be.false;
  });

  it('is false in dialog mode (dialog mode has no detail shell)', () => {
    expect(
      isReadOnlyDetail({
        excludedOperations: READ_ONLY,
        front: { detailMode: 'dialog' },
        moduleName: 'data-change',
      }),
    ).to.be.false;
  });

  it('is false when the detail file is excluded by the module', () => {
    expect(
      isReadOnlyDetail({
        excludedFiles: ['data-change-detail.component.ts'],
        excludedOperations: READ_ONLY,
        moduleName: 'data-change',
      }),
    ).to.be.false;
  });
});

describe('hasRowActions with a read-only detail', () => {
  const READ_ONLY = ['create', 'createBatch', 'update', 'updateById', 'delete', 'deleteById'];

  it('is true: the row menu holds View even with no edit and no delete', () => {
    expect(hasRowActions({ excludedOperations: READ_ONLY, moduleName: 'data-change' })).to.be.true;
  });

  it('is false when the detail is not read-only and nothing else is left', () => {
    expect(
      hasRowActions({ excludedOperations: [...READ_ONLY, 'findById'], moduleName: 'data-change' }),
    ).to.be.false;
    expect(
      hasRowActions({
        excludedOperations: READ_ONLY.filter((operation) => operation !== 'create'),
        moduleName: 'data-change',
      }),
    ).to.be.false;
  });
});
