/**
 * Increment 2, point 2 of the i18n translations UI (design.md D2): the
 * generated `<mod>NewResolver` becomes i18n-aware for aggregates with at
 * least one `isI18n: true` field.
 *
 * Contract (design.md D2 + spec.md "Resolver i18n-aware con carga del
 * registro base como guía"):
 *   - When the route carries BOTH `:id` and `:langId` (creating the
 *     translation of an EXISTING row), the resolver fetches the row via
 *     `queryFindById` with `Content-Language` set to the BASE language
 *     (`environment.lang.base`) — NOT the target `:langId` — because the
 *     backend's i18n join (`CoreAddI18nConstraintService`) resolves the
 *     companion translation SOLELY from the `Content-Language` header (see
 *     `@app/__module_name__/application/find/*-find-*-by-id.handler.ts.eta`):
 *     there is no separate "read this lang, but give me that lang's guide"
 *     lever. To show the user "the original text to translate", the read
 *     itself must be pinned to the base lang.
 *   - When `:id`/`:langId` are absent (creating the BASE row), the resolver
 *     keeps its pre-i18n behavior (`true`, or the relational-options bundle).
 *   - Non-i18n modules: `NewResolver` is byte-for-byte unchanged.
 *
 * Both compile-check AND render-string assertions per design.md D5 — a
 * regex match alone would be a false green if the emitted TS didn't
 * typecheck (e.g. a missing `environment` import).
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_RESOLVERS = `${TEMPLATES_DIR}/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta`;

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

const I18N_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'label',
  moduleNames: 'labels',
};

const PLAIN_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamPermission',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'permission',
  moduleNames: 'permissions',
};

describe('frontend codegen — i18n-aware NewResolver (increment 2, point 2)', () => {
  it('i18n module: NewResolver reads :id/:langId, fetches the guide with Content-Language = environment.lang.base', () => {
    const out = render(TEMPLATE_RESOLVERS, buildTemplateData(I18N_SCHEMA));

    expect(out).to.include("route.paramMap.get('id')");
    expect(out).to.include("route.paramMap.get('langId')");
    expect(out).to.include("import { environment } from 'environments/environment';");
    expect(out).to.include("'Content-Language': environment.lang.base");
    expect(out).to.include('if (id && langId)');

    const diagnostics = typecheckRenderedFrontend({
      fileName: '/data-access/label.resolvers.ts',
      schema: I18N_SCHEMA,
      siblingFiles: {
        '/data-access/label.detail-config.ts': `
          import type { TypedDocumentNode } from '@apollo/client/core';
          import type { IamLabel } from '@src/src/app/aurora.types';
          export const LABEL_DETAIL_CONFIG = {
            objectKey: 'object' as const,
            queryObject: {} as unknown as TypedDocumentNode<{ object: IamLabel | null }, unknown>,
          } as const;
        `,
        '/label.columns.ts': 'export function getLabelStandaloneColumns(): unknown[] { return []; }',
        '/data-access/label.list-config.ts': `
          export const LABEL_LIST_CONFIG = { paginationKey: 'objects' as const, queryPagination: {} as unknown } as const;
        `,
      },
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('i18n module: DetailResolver (edit route) pins Content-Language to the route :langId TARGET, not base', () => {
    const out = render(TEMPLATE_RESOLVERS, buildTemplateData(I18N_SCHEMA));

    // Isolate the DetailResolver body (from its declaration to the next export).
    const detailBlock = out.match(/export const labelDetailResolver[\s\S]*?\n};/);
    expect(detailBlock, 'DetailResolver must be present').to.not.be.null;
    const detail = detailBlock![0];

    expect(detail).to.include("const langId = route.paramMap.get('langId');");
    // EDIT loads the TARGET locale (route :langId), NOT environment.lang.base (that's NEW's guide).
    expect(detail).to.include("'Content-Language': langId");
    expect(detail).to.not.include('environment.lang.base');

    const diagnostics = typecheckRenderedFrontend({
      fileName: '/data-access/label.resolvers.ts',
      schema: I18N_SCHEMA,
      siblingFiles: {
        '/data-access/label.detail-config.ts': `
          import type { TypedDocumentNode } from '@apollo/client/core';
          import type { IamLabel } from '@src/src/app/aurora.types';
          export const LABEL_DETAIL_CONFIG = {
            objectKey: 'object' as const,
            queryObject: {} as unknown as TypedDocumentNode<{ object: IamLabel | null }, unknown>,
          } as const;
        `,
        '/label.columns.ts': 'export function getLabelStandaloneColumns(): unknown[] { return []; }',
        '/data-access/label.list-config.ts': `
          export const LABEL_LIST_CONFIG = { paginationKey: 'objects' as const, queryPagination: {} as unknown } as const;
        `,
      },
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('non-i18n module: NewResolver is unchanged (still `ResolveFn<boolean> => true`) and DetailResolver sets no Content-Language', () => {
    const out = render(TEMPLATE_RESOLVERS, buildTemplateData(PLAIN_SCHEMA));

    expect(out).to.include('export const permissionNewResolver: ResolveFn<boolean> = () => {\n  return true;\n};');
    expect(out).to.not.include("route.paramMap.get('langId')");
    expect(out).to.not.include('environment.lang.base');
    expect(out).to.not.include("'Content-Language'");
  });
});
