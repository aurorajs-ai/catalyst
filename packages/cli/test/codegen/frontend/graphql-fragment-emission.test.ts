/**
 * `static-graphql-documents` — the `__module_name__.graphql.ts.eta` template
 * moves from a runtime-composable `export const fields = \`...\`` string
 * (expanded at module-load via `${fields}`/`#FIELDS`) to a REAL GraphQL
 * fragment (`fragment <Aggregate>Fields on <Aggregate>`) that operations
 * spread (`...<Aggregate>Fields`) and interpolate
 * (`${<camelAggregate>Fields}`) — the canonical Apollo fragment-colocation
 * pattern, statically analyzable by `graphql-tag-pluck`/graphql-codegen.
 *
 * Every emitted const (the fragment AND every operation, including the ones
 * that carry no fragment spread) is additionally annotated with
 * `TypedDocumentNode<TResult, TVariables>`, importing the per-operation
 * result/variables types from the generated `aurora.types.ts` — closing the
 * "campo inexistente pasa todos los builds" bug class this change targets.
 *
 * See openspec/changes/static-graphql-documents/{proposal,design}.md and
 * specs/frontend-graphql-documents/spec.md.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { getClassNameAdditionalApi, hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_GRAPHQL = `${TEMPLATES_DIR}/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta`;

/**
 * Built via concatenation (not a literal `'${...}'` string) so ESLint's
 * `no-template-curly-in-string` — a real footgun detector for "forgot to use
 * backticks" — doesn't flag an INTENTIONAL literal substring check.
 */
const interpolationOf = (name: string): string => '${' + name + '}';
const FRAGMENT_INTERPOLATION = interpolationOf('iamPermissionFields');
const OLD_FIELDS_INTERPOLATION = interpolationOf('fields');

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

/** Scalar-only aggregate — no i18n, no relations, no additionalApis (task 2.3 baseline). */
function plainSchema(): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamPermission',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
      { maxLength: 128, name: 'code', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: 'permission',
    moduleNames: 'permissions',
  };
}

/**
 * Hyphenated bounded-context naming (o-auth) — the riskiest case of the
 * cross-tool contract with `change-case`/lodash `camelCase`: `boundedContextName`
 * carries a literal hyphen (`o-auth`), and `toPascalCase`/`toCamelCase` MUST
 * collapse it to `OAuth`/`oAuth` (not `O-auth`/`o-Auth`, not a stray dash) for
 * every derived identifier — fragment name, fragment const, operation names,
 * and the imported `<Op>Query`/`<Op>QueryVariables` type names all depend on
 * this. Pins the naming for the SAME aggregate shape `plainSchema()` above
 * already covers (scalar-only, no i18n, no relations, no additionalApis), so
 * the only variable under test is the hyphenated `boundedContextName`.
 */
function oAuthScopeSchema(): ModuleDefinitionSchema {
  return {
    aggregateName: 'OAuthScope',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
      { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'o-auth',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: 'scope',
    moduleNames: 'scopes',
  };
}

const renderWithAdditionalApis = (additionalApis: NonNullable<ModuleDefinitionSchema['additionalApis']>): string =>
  render(TEMPLATE_GRAPHQL, buildTemplateData({ ...plainSchema(), additionalApis }));

describe('frontend codegen — GraphQL fragment + TypedDocumentNode emission', () => {
  const schema = plainSchema();
  const out = render(TEMPLATE_GRAPHQL, buildTemplateData(schema));

  describe('per-aggregate fragment (D1)', () => {
    it('emits exactly one named fragment, no export const fields string', () => {
      expect(out).to.include('export const iamPermissionFields');
      expect(out).to.match(/fragment IamPermissionFields on IamPermission \{/);
      expect(out).to.not.match(/export const fields = `/);
    });

    it('fragment body selects the non-PK scalars', () => {
      const fragmentMatch = out.match(
        /fragment IamPermissionFields on IamPermission \{([\s\S]*?)\n {2}\}/,
      );
      expect(fragmentMatch, 'fragment body must be present').to.not.equal(null);
      const lines = fragmentMatch![1].split('\n').map((l) => l.trim()).filter(Boolean);
      expect(lines).to.include('name');
      expect(lines).to.include('code');
      // The primary key is selected explicitly by each operation (outside the
      // fragment) exactly as the old `fields` string never carried it either.
      expect(lines).to.not.include('id');
    });

    it('fragment const is annotated with a TypedDocumentNode<...Fragment, unknown>', () => {
      expect(out).to.match(
        /export const iamPermissionFields: TypedDocumentNode<IamPermissionFieldsFragment, unknown> = gql`/,
      );
    });
  });

  describe('object-body operations spread + interpolate the fragment (D1)', () => {
    it('getQuery/findByIdQuery/findQuery spread the fragment and drop #FIELDS', () => {
      expect(out).to.not.include('#FIELDS');

      const getQueryBlock = out.match(/export const getQuery[\s\S]*?`;/)![0];
      expect(getQueryBlock).to.include('...IamPermissionFields');
      expect(getQueryBlock).to.include(FRAGMENT_INTERPOLATION);

      const findByIdBlock = out.match(/export const findByIdQuery[\s\S]*?`;/)![0];
      expect(findByIdBlock).to.include('...IamPermissionFields');
      expect(findByIdBlock).to.include(FRAGMENT_INTERPOLATION);

      const findBlock = out.match(/export const findQuery[\s\S]*?`;/)![0];
      expect(findBlock).to.include('...IamPermissionFields');
      expect(findBlock).to.include(FRAGMENT_INTERPOLATION);
    });

    it('createMutation/updateByIdMutation/updateMutation/deleteByIdMutation/deleteMutation spread + interpolate, drop the old fields interpolation', () => {
      expect(out).to.not.include(OLD_FIELDS_INTERPOLATION);

      for (const name of [
        'createMutation',
        'updateByIdMutation',
        'updateMutation',
        'deleteByIdMutation',
        'deleteMutation',
      ]) {
        const block = out.match(new RegExp(`export const ${name}[\\s\\S]*?\`;`))![0];
        expect(block, `${name} must spread the fragment`).to.include('...IamPermissionFields');
        expect(block, `${name} must interpolate the fragment definition`).to.include(
          FRAGMENT_INTERPOLATION,
        );
      }
    });
  });

  describe('operations WITHOUT an object body carry no fragment (D1)', () => {
    it('paginationQuery has no spread/interpolation and keeps total/rows/count', () => {
      const block = out.match(/export const paginationQuery[\s\S]*?`;/)![0];
      expect(block).to.not.include('...IamPermissionFields');
      expect(block).to.not.include(FRAGMENT_INTERPOLATION);
      expect(block).to.include('total');
      expect(block).to.include('rows');
      expect(block).to.include('count');
    });

    it('insertMutation has no spread/interpolation (returns Boolean)', () => {
      const block = out.match(/export const insertMutation[\s\S]*?`;/)![0];
      expect(block).to.not.include('...IamPermissionFields');
      expect(block).to.not.include(FRAGMENT_INTERPOLATION);
    });
  });

  describe('TypedDocumentNode annotation per operation (D2)', () => {
    it('imports TypedDocumentNode from @apollo/client/core', () => {
      expect(out).to.match(
        /import\s*\{\s*type TypedDocumentNode\s*\}\s*from\s*'@apollo\/client\/core';/,
      );
    });

    it('imports the per-operation result/variables types from aurora.types.ts', () => {
      expect(out).to.match(/from\s*'@src\/src\/app\/aurora\.types';/);
      expect(out).to.include('type IamGetPermissionsQuery');
      expect(out).to.include('type IamGetPermissionsQueryVariables');
      expect(out).to.include('type IamCreatePermissionMutation');
      expect(out).to.include('type IamCreatePermissionMutationVariables');
    });

    it('getQuery is annotated TypedDocumentNode<IamGetPermissionsQuery, IamGetPermissionsQueryVariables>', () => {
      expect(out).to.match(
        /export const getQuery: TypedDocumentNode<IamGetPermissionsQuery, IamGetPermissionsQueryVariables> = gql`/,
      );
    });

    it('createMutation is annotated TypedDocumentNode<IamCreatePermissionMutation, IamCreatePermissionMutationVariables>', () => {
      expect(out).to.match(
        /export const createMutation: TypedDocumentNode<IamCreatePermissionMutation, IamCreatePermissionMutationVariables> = gql`/,
      );
    });

    it('paginationQuery and insertMutation are ALSO annotated even without a fragment spread', () => {
      expect(out).to.match(
        /export const paginationQuery: TypedDocumentNode<IamPaginatePermissionsQuery, IamPaginatePermissionsQueryVariables> = gql`/,
      );
      expect(out).to.match(
        /export const insertMutation: TypedDocumentNode<IamCreatePermissionsMutation, IamCreatePermissionsMutationVariables> = gql`/,
      );
    });
  });

  describe('non-regression: no leftover runtime-composition tokens anywhere in the render', () => {
    it('the full render contains no #FIELDS, no old fields interpolation, and no `export const fields`', () => {
      expect(out).to.not.include('#FIELDS');
      expect(out).to.not.include(OLD_FIELDS_INTERPOLATION);
      expect(out).to.not.match(/export const fields\b/);
    });
  });

  describe('the full render typechecks (task 5.2)', () => {
    /**
     * Module augmentation of `@src/src/app/aurora.types` with every
     * operation type name the render imports — the exact deterministic
     * `<Bc><Op><Module(s)>` + `Query`/`QueryVariables`/`Mutation`/
     * `MutationVariables` set for the `IamPermission` fixture, plus the
     * fragment's own `IamPermissionFieldsFragment`. Left EMPTY on purpose:
     * `TypedDocumentNode<TResult, TVariables>` carries TResult/TVariables
     * only through an OPTIONAL phantom property, so a `gql` call (typed
     * `{}` in this harness) is assignable regardless of their shape — same
     * as the real `@graphql-typed-document-node/core` behavior. What THIS
     * test actually proves: every type name the render imports really
     * exists (a typo in the deterministic name derivation would surface as
     * a "has no exported member" diagnostic) and the whole file is
     * otherwise syntactically valid TypeScript.
     */
    const OPERATION_TYPES_AMBIENT = `
declare module '@src/src/app/aurora.types' {
  export interface IamPaginatePermissionsQuery {}
  export interface IamPaginatePermissionsQueryVariables {}
  export interface IamGetPermissionsQuery {}
  export interface IamGetPermissionsQueryVariables {}
  export interface IamFindPermissionByIdQuery {}
  export interface IamFindPermissionByIdQueryVariables {}
  export interface IamFindPermissionQuery {}
  export interface IamFindPermissionQueryVariables {}
  export interface IamCreatePermissionMutation {}
  export interface IamCreatePermissionMutationVariables {}
  export interface IamCreatePermissionsMutation {}
  export interface IamCreatePermissionsMutationVariables {}
  export interface IamUpdatePermissionByIdMutation {}
  export interface IamUpdatePermissionByIdMutationVariables {}
  export interface IamUpdatePermissionsMutation {}
  export interface IamUpdatePermissionsMutationVariables {}
  export interface IamDeletePermissionByIdMutation {}
  export interface IamDeletePermissionByIdMutationVariables {}
  export interface IamDeletePermissionsMutation {}
  export interface IamDeletePermissionsMutationVariables {}
  export interface IamPermissionFieldsFragment {}
}
`;

    it('fragment + every operation (spread and non-spread) typecheck with zero diagnostics', () => {
      const diagnostics = typecheckRenderedFrontend({
        extraAmbient: OPERATION_TYPES_AMBIENT,
        fileName: '/iam/permission/data-access/permission.graphql.ts',
        schema,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('hyphenated bounded context (o-auth) — naming pinned', () => {
    const oAuthSchema = oAuthScopeSchema();
    const oAuthOut = render(TEMPLATE_GRAPHQL, buildTemplateData(oAuthSchema));

    it('fragment name/const are PascalCase/camelCase of the aggregate, hyphen collapsed to OAuth/oAuth', () => {
      expect(oAuthOut).to.include('export const oAuthScopeFields');
      expect(oAuthOut).to.match(/fragment OAuthScopeFields on OAuthScope \{/);
      expect(oAuthOut).to.match(
        /export const oAuthScopeFields: TypedDocumentNode<OAuthScopeFieldsFragment, unknown> = gql`/,
      );
    });

    it('operation literals use the OAuth PascalCase prefix (bc + Op + Module(s))', () => {
      expect(oAuthOut).to.match(/query OAuthPaginateScopes\s*\(/);
      expect(oAuthOut).to.match(/query OAuthGetScopes\s*\(/);
      expect(oAuthOut).to.match(/query OAuthFindScopeById\s*\(/);
      expect(oAuthOut).to.match(/query OAuthFindScope\s*\(/);
      expect(oAuthOut).to.match(/mutation OAuthCreateScope\s*\(/);
      expect(oAuthOut).to.match(/mutation OAuthCreateScopes\s*\(/);
      expect(oAuthOut).to.match(/mutation OAuthUpdateScopeById\s*\(/);
      expect(oAuthOut).to.match(/mutation OAuthUpdateScopes\s*\(/);
      expect(oAuthOut).to.match(/mutation OAuthDeleteScopeById\s*\(/);
      expect(oAuthOut).to.match(/mutation OAuthDeleteScopes\s*\(/);
    });

    it('resolver call sites use the oAuth camelCase prefix', () => {
      expect(oAuthOut).to.match(/pagination:\s*oAuthPaginateScopes\s*\(/);
      expect(oAuthOut).to.match(/objects:\s*oAuthGetScopes\s*\(/);
    });

    it('imports the operation types from aurora.types.ts with the OAuth PascalCase prefix', () => {
      expect(oAuthOut).to.include('type OAuthPaginateScopesQuery');
      expect(oAuthOut).to.include('type OAuthPaginateScopesQueryVariables');
      expect(oAuthOut).to.include('type OAuthGetScopesQuery');
      expect(oAuthOut).to.include('type OAuthCreateScopeMutation');
      expect(oAuthOut).to.include('type OAuthCreateScopeMutationVariables');
    });

    it('getQuery/createMutation are annotated with the OAuth-prefixed TypedDocumentNode', () => {
      expect(oAuthOut).to.match(
        /export const getQuery: TypedDocumentNode<OAuthGetScopesQuery, OAuthGetScopesQueryVariables> = gql`/,
      );
      expect(oAuthOut).to.match(
        /export const createMutation: TypedDocumentNode<OAuthCreateScopeMutation, OAuthCreateScopeMutationVariables> = gql`/,
      );
    });

    it('spreads the OAuth-prefixed fragment and carries no leftover runtime-composition tokens', () => {
      const getQueryBlock = oAuthOut.match(/export const getQuery[\s\S]*?`;/)![0];
      expect(getQueryBlock).to.include('...OAuthScopeFields');
      expect(getQueryBlock).to.include(interpolationOf('oAuthScopeFields'));

      expect(oAuthOut).to.not.include('#FIELDS');
      expect(oAuthOut).to.not.include(interpolationOf('fields'));
      expect(oAuthOut).to.not.match(/export const fields\b/);
    });

    it('typechecks with zero diagnostics', () => {
      const OPERATION_TYPES_AMBIENT = `
declare module '@src/src/app/aurora.types' {
  export interface OAuthPaginateScopesQuery {}
  export interface OAuthPaginateScopesQueryVariables {}
  export interface OAuthGetScopesQuery {}
  export interface OAuthGetScopesQueryVariables {}
  export interface OAuthFindScopeByIdQuery {}
  export interface OAuthFindScopeByIdQueryVariables {}
  export interface OAuthFindScopeQuery {}
  export interface OAuthFindScopeQueryVariables {}
  export interface OAuthCreateScopeMutation {}
  export interface OAuthCreateScopeMutationVariables {}
  export interface OAuthCreateScopesMutation {}
  export interface OAuthCreateScopesMutationVariables {}
  export interface OAuthUpdateScopeByIdMutation {}
  export interface OAuthUpdateScopeByIdMutationVariables {}
  export interface OAuthUpdateScopesMutation {}
  export interface OAuthUpdateScopesMutationVariables {}
  export interface OAuthDeleteScopeByIdMutation {}
  export interface OAuthDeleteScopeByIdMutationVariables {}
  export interface OAuthDeleteScopesMutation {}
  export interface OAuthDeleteScopesMutationVariables {}
  export interface OAuthScopeFieldsFragment {}
}
`;

      const diagnostics = typecheckRenderedFrontend({
        extraAmbient: OPERATION_TYPES_AMBIENT,
        fileName: '/o-auth/scope/data-access/scope.graphql.ts',
        schema: oAuthSchema,
        source: oAuthOut,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('frontend codegen — additionalApis excludedLayers (ui layer)', () => {
    const restOnly = {
      excludedLayers: ['graphql', 'ui'],
      httpMethod: 'post',
      path: 'iam/permission/forgot-password',
      resolverType: 'mutation',
    } as const;
    const kept = { httpMethod: 'get', path: 'iam/permission/list-mine', resolverType: 'query' } as const;
    const hidden = { excludedLayers: ['ui'], httpMethod: 'get', path: 'iam/permission/list-all', resolverType: 'query' } as const;

    it('a REST-only entry emits no document and no type import', () => {
      const out = renderWithAdditionalApis([restOnly as never]);
      const opName = getClassNameAdditionalApi(restOnly as never);

      expect(out).to.not.contain(`${opName}Mutation`);
      expect(out).to.not.contain(`${opName}MutationVariables`);
      expect(out).to.not.contain('Mutation additionalApis');
    });

    it('only the ui-excluded entry disappears, the other keeps its document under the section comment', () => {
      const out = renderWithAdditionalApis([hidden as never, kept as never]);

      expect(out).to.contain(`${getClassNameAdditionalApi(kept as never)}Query`);
      expect(out).to.not.contain(`${getClassNameAdditionalApi(hidden as never)}Query`);
      expect(out).to.contain('// Queries additionalApis');
    });

    it('a section comment is not emitted when every query entry is excluded from ui', () => {
      expect(renderWithAdditionalApis([hidden as never])).to.not.contain('// Queries additionalApis');
    });

    it('graphql alone keeps the document, exactly as declared', () => {
      const graphqlOnly = { ...kept, excludedLayers: ['graphql'] } as const;
      const out = renderWithAdditionalApis([graphqlOnly as never]);

      expect(out).to.contain(`${getClassNameAdditionalApi(graphqlOnly as never)}Query`);
    });
  });
});
