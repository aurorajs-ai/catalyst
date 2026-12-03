/**
 * Judgment-day Fix 3: the relational (composite) i18n branch had ZERO compile
 * coverage — all prior i18n fixtures were relation-free, so the composite
 * `NewResolver`/`DetailResolver` (`forkJoin({ item, ...options })`), the
 * `guide?.item` detail branch, and FK-field disabling shipped unverified.
 *
 * Concrete risk flagged: the form's disable loop keys on
 * `notI18nFieldNames.has(f.name)` — if a many-to-one FK field's emitted control
 * name diverged from `toCamelCase(getPropertyName(prop))`, the FK control would
 * never be disabled on a non-base translation (violating D3). This fixture
 * (`iam/label-with-relation`: i18n `name` + a many-to-one FK `permissionId`
 * with a search-select widget) proves the composite branches compile AND the
 * FK control IS disabled while the i18n field is NOT.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');
const TEMPLATES_DIR = getTemplatesDir();

const T_RESOLVERS = `${TEMPLATES_DIR}/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta`;
const T_FORM = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`;
const T_DETAIL = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta`;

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

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

/** Ambient for the FK relation target (IamPermission) — module augmentation merges. */
const PERMISSION_TYPE_AMBIENT = `
declare module '@src/src/app/aurora.types' {
  export interface IamPermission {
    id: string;
    code: string;
    name: string;
  }
}
`;

const LIST_CONFIG_STUB = `
export const LABEL_WITH_RELATION_LIST_CONFIG = {
  paginationKey: 'objects' as const,
  queryPagination: {} as unknown,
  getKey: 'objects' as const,
  queryGet: {} as unknown,
} as const;
`;
const DETAIL_CONFIG_STUB = `
import type { TypedDocumentNode } from '@apollo/client/core';
import type { IamLabelWithRelation } from '@src/src/app/aurora.types';
export const LABEL_WITH_RELATION_DETAIL_CONFIG = {
  objectKey: 'object' as const,
  queryObject: {} as unknown as TypedDocumentNode<{ object: IamLabelWithRelation | null }, unknown>,
} as const;
`;
const PERMISSION_BARREL_STUB = `
import type { TypedDocumentNode } from '@apollo/client/core';
import type { IamPermission } from '@src/src/app/aurora.types';
export const PERMISSION_LIST_CONFIG = {
  getKey: 'objects' as const,
  queryGet: {} as unknown as TypedDocumentNode<{ objects: IamPermission[] }, unknown>,
} as const;
`;
const COLUMNS_STUB = `export function getLabelWithRelationStandaloneColumns(): unknown[] { return []; }`;

describe('frontend codegen — relational i18n coverage (judgment-day Fix 3)', () => {
  const schema = withFixturesCwd(() => loadSchema('iam', 'label-with-relation'));

  it('composite resolver branch (New guide + Detail edit) typechecks with a many-to-one FK', () => {
    const out = withFixturesCwd(() => render(T_RESOLVERS, buildTemplateData(schema)));

    // Composite NewResolver: guide item + relational options in one forkJoin.
    expect(out).to.include('return forkJoin({ item: item$, permissionOptions: permissionOptions$ });');
    // Composite DetailResolver still pins Content-Language to the target langId.
    expect(out).to.include("headers: langId ? { 'Content-Language': langId } : undefined,");

    // static-graphql-documents (D3 clean break): `fields` no longer exists on
    // LIST_CONFIG/DETAIL_CONFIG — the resolver must not destructure or forward
    // it, and the query fetchers infer their type from the TypedDocumentNode
    // document itself rather than a caller-supplied `<T>` for queryFindById/
    // queryGet (queryPaginate keeps its explicit `<T>` — its `rows` field is an
    // untyped JSON scalar with no fragment to infer from).
    expect(out).to.not.match(/\bfields\b/);
    expect(out).to.include('queryFindById(queryObject, objectKey, id,');
    expect(out).to.include('queryGet(\n');

    const diagnostics = typecheckRenderedFrontend({
      extraAmbient: PERMISSION_TYPE_AMBIENT,
      fileName: '/iam/label-with-relation/data-access/label-with-relation.resolvers.ts',
      schema,
      siblingFiles: {
        '/iam/label-with-relation/data-access/label-with-relation.detail-config.ts': DETAIL_CONFIG_STUB,
        '/iam/label-with-relation/data-access/label-with-relation.list-config.ts': LIST_CONFIG_STUB,
        '/iam/label-with-relation/label-with-relation.columns.ts': COLUMNS_STUB,
        '/iam/permission/data-access.ts': PERMISSION_BARREL_STUB,
      },
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('form disables the FK control (permissionId) but NOT the i18n field (name), and typechecks', () => {
    const out = withFixturesCwd(() => render(T_FORM, buildTemplateData(schema)));

    // FK control name derives identically on both sides (toCamelCase(getPropertyName)),
    // so the disable loop DOES reach it — this is the regression the review flagged.
    expect(out).to.include('disabled(path.permissionId, { when: () => this.disableNotI18nFields() });');
    // The i18n field must stay editable.
    expect(out).to.not.include('disabled(path.name,');

    const diagnostics = typecheckRenderedFrontend({
      extraAmbient: PERMISSION_TYPE_AMBIENT,
      fileName: '/iam/label-with-relation/features/label-with-relation-form.component.ts',
      schema,
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('detail composite guide branch (guide?.item) typechecks', () => {
    const out = withFixturesCwd(() => render(T_DETAIL, buildTemplateData(schema)));

    expect(out).to.include("const guide = this.route.snapshot.data['init'] as { item?: IamLabelWithRelation | null }");
    expect(out).to.include('this.shell.setInitial(guide.item);');

    const diagnostics = typecheckRenderedFrontend({
      extraAmbient: PERMISSION_TYPE_AMBIENT,
      fileName: '/iam/label-with-relation/features/label-with-relation-detail.component.ts',
      schema,
      siblingFiles: {
        '/iam/label-with-relation/data-access/label-with-relation.detail-config.ts': DETAIL_CONFIG_STUB,
        '/iam/label-with-relation/data-access/label-with-relation.list-config.ts': LIST_CONFIG_STUB,
        '/iam/label-with-relation/features/label-with-relation-form.component.ts': `export declare class LabelWithRelationFormComponent {}`,
      },
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });
});
