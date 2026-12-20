/**
 * A read-only detail (every `ui` write operation excluded) renders from the read-only-detail
 * partial, which reads `route.snapshot.data['item']` as the record itself. Its DetailResolver must
 * therefore return the plain record even when the module has relation option selectors: wrapping
 * it in `forkJoin({ item, <rel>Options })` leaves every field of the page empty, and the page
 * never reads the option lists.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.ts';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const TEMPLATE_RESOLVERS = `${getTemplatesDir()}/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta`;

const READ_ONLY_EXCLUSIONS = ['create', 'createBatch', 'update', 'updateById'];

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

/** Fixture `iam/label-with-relation`: one many-to-one `search-select` relation (`permissionOptions`). */
function loadReadOnlySchema(excludedFiles: string[]): ModuleDefinitionSchema {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    const base = loadSchema('iam', 'label-with-relation');
    return { ...base, excludedFiles, excludedOperations: READ_ONLY_EXCLUSIONS } as ModuleDefinitionSchema;
  } finally {
    process.chdir(previous);
  }
}

function renderResolvers(schema: ModuleDefinitionSchema): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return render(TEMPLATE_RESOLVERS, {
      gender: GENDER,
      genderKey: 'M',
      i18nStrategy: schema.i18nStrategy ?? 'embedded',
      isI18n: hasI18nProperties(schema.aggregateProperties),
      propertyType: PROPERTY_TYPE,
      relationshipType: RELATIONSHIP_TYPE,
      schema,
      widgetType: WidgetType,
    });
  } finally {
    process.chdir(previous);
  }
}

/** Named imports whose identifier never appears outside the import declarations. */
function unusedImports(source: string): string[] {
  const importPattern = /^import\s*\{([^}]*)\}\s*from\s*'[^']+';$/gm;
  const names = [...source.matchAll(importPattern)].flatMap((match) =>
    match[1]
      .split(',')
      .map((item) => item.trim().replace(/^type\s+/, ''))
      .filter(Boolean),
  );
  const body = source.replaceAll(importPattern, '');

  return names.filter((name) => !new RegExp(`\\b${name}\\b`).test(body));
}

/* Without the columns file the ListResolver keeps its fixed-default shape, a forkJoin over the page. */
const LIST_VARIANTS: Array<[string, string[]]> = [
  ['list with URL state', []],
  ['list without columns file', ['label-with-relation.columns.ts']],
];

for (const [variant, excludedFiles] of LIST_VARIANTS) describe(`frontend codegen — read-only detail with relation option selectors (${variant})`, () => {
  const schema = loadReadOnlySchema(excludedFiles);
  const out = renderResolvers(schema);

  it('the DetailResolver returns the plain record, never a forkJoin wrapper with option lists', () => {
    const detail = out.match(/export const labelWithRelationDetailResolver[\s\S]*?\n};/);
    expect(detail, 'DetailResolver must be present').to.not.be.null;

    expect(detail![0]).to.include('ResolveFn<IamLabelWithRelation | null>');
    expect(detail![0]).to.not.include('forkJoin');
    expect(detail![0]).to.not.include('permissionOptions');
  });

  it('emits no option loader and no NewResolver', () => {
    expect(out).to.not.include('permissionOptions');
    expect(out).to.not.include('NewResolver');
  });

  it('imports nothing it does not use', () => {
    expect(unusedImports(out)).to.deep.equal([]);
  });

  it('typechecks (no missing import)', () => {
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
});
