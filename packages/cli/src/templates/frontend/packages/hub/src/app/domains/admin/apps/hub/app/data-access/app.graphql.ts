/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type HubAppFieldsFragment,
  type HubCreateAppMutation,
  type HubCreateAppMutationVariables,
  type HubDeleteAppByIdMutation,
  type HubDeleteAppByIdMutationVariables,
  type HubFindAppByIdQuery,
  type HubFindAppByIdQueryVariables,
  type HubFindAppQuery,
  type HubFindAppQueryVariables,
  type HubGetAppsQuery,
  type HubGetAppsQueryVariables,
  type HubPaginateAppsQuery,
  type HubPaginateAppsQueryVariables,
  type HubUpdateAppByIdMutation,
  type HubUpdateAppByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const hubAppFields: TypedDocumentNode<HubAppFieldsFragment, unknown> = gql`
  fragment HubAppFields on HubApp {
    rowId
    code
    name
    description
    url
    icon
    color
    sort
    applicationId
    isActive
    createdAt
    updatedAt
  }
`;
// Note: `accounts` (the hub_app_account m2m pivot, per-user launchpad preferences) IS exposed on
// `HubApp` by the backend SDL (backend/src/@api/hub/app/graphql/hub-app.graphql:90) — it was added
// there by hand after this file was written and is not selected here because the launchpad
// component reads its own per-user preferences through a dedicated hand-written query
// (`hub-launchpad.component.ts` / `launchpad.graphql.ts`), not through this generic fragment.
//
// Note: `application` is NOT selected either, by BR-HUB-APP-003 (blocking): `hubSanitizeEagerLoads()`
// strips `relations` from every hub/app read, so a client can never eager-load OAuthApplication
// through this fragment. See app.cross-context.spec.ts.

// default methods
export const paginationQuery: TypedDocumentNode<
  HubPaginateAppsQuery,
  HubPaginateAppsQueryVariables
> = gql`
  query HubPaginateApps($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: hubPaginateApps(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<HubGetAppsQuery, HubGetAppsQueryVariables> = gql`
  query HubGetApps($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: hubGetApps(query: $query, constraint: $constraint) {
      id
      ...HubAppFields
    }
  }
  ${hubAppFields}
`;

export const findByIdQuery: TypedDocumentNode<HubFindAppByIdQuery, HubFindAppByIdQueryVariables> =
  gql`
    query HubFindAppById($id: ID, $constraint: QueryStatementInput) {
      object: hubFindAppById(id: $id, constraint: $constraint) {
        id
        ...HubAppFields
      }
    }
    ${hubAppFields}
  `;

export const findQuery: TypedDocumentNode<HubFindAppQuery, HubFindAppQueryVariables> = gql`
  query HubFindApp($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: hubFindApp(query: $query, constraint: $constraint) {
      id
      ...HubAppFields
    }
  }
  ${hubAppFields}
`;

export const createMutation: TypedDocumentNode<
  HubCreateAppMutation,
  HubCreateAppMutationVariables
> = gql`
  mutation HubCreateApp($payload: HubCreateAppInput!) {
    hubCreateApp(payload: $payload) {
      ...HubAppFields
      # #region customizations
      # The one-time credential bundle (BR-HUB-APP-003). The backend populates it ONLY on this
      # mutation; the secret is bcrypt-hashed at rest and masked by @Format on every read path, so
      # if this selection is dropped the secret is unrecoverable and the satellite app can never
      # authenticate. Do NOT remove it on a regen.
      credentials {
        hubServerUrl
        code
        secret
        redirectUri
      }
      # #endregion customizations
    }
  }
  ${hubAppFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  HubUpdateAppByIdMutation,
  HubUpdateAppByIdMutationVariables
> = gql`
  mutation HubUpdateAppById($payload: HubUpdateAppByIdInput!, $constraint: QueryStatementInput) {
    hubUpdateAppById(payload: $payload, constraint: $constraint) {
      ...HubAppFields
    }
  }
  ${hubAppFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  HubDeleteAppByIdMutation,
  HubDeleteAppByIdMutationVariables
> = gql`
  mutation HubDeleteAppById($id: ID!, $constraint: QueryStatementInput) {
    hubDeleteAppById(id: $id, constraint: $constraint) {
      ...HubAppFields
    }
  }
  ${hubAppFields}
`;

// Note: the `additionalApis` config in `blueprint/hub/app.module.yaml` (toggle-favorite,
// save-my-launchpad-layout, my-preferences) declares these 3 endpoints, but the CLI's generic
// additionalApi template always emits the `query`/`constraint` + `HubUpdateAppByIdInput` +
// full-fragment-return shape — it has no lever to express a bespoke input/output contract. The
// REAL backend SDL (`hub-app.graphql`) defines these with dedicated types
// (`HubToggleFavoriteAppInput`/`HubToggleFavoriteResult`, `HubSaveMyLaunchpadLayoutInput` →
// `Boolean!`, `hubMyPreferencesApp` with NO arguments → `[HubAppPreference!]!`) that the generic
// template cannot produce. `pnpm graphql:types` — enabled by static-graphql-documents — is what
// caught this: the 3 generated exports collided (same operation names) with the CORRECT,
// hand-written versions in `hub/launchpad/data-access/launchpad.graphql.ts`, which is what the app
// actually consumes (`hub-launchpad.component.ts`). Removed here in favor of that hand-written
// source; this is a CLI additionalApi-codegen limitation (no way to declare a custom shape in
// YAML), not something this change's template rewrite caused — flagged for a follow-up CLI
// improvement, not fixed here.
