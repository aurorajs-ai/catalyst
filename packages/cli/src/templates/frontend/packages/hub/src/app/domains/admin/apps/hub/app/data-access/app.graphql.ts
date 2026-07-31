/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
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
    application {
      id
      rowId
      code
      name
      isMaster
    }
    isActive
    createdAt
    updatedAt
  }
`;
// Note: `accounts` (the hub_app_account m2m pivot, per-user launchpad preferences) is declared as
// a relationship in cliter/hub/app.aurora.yaml, but the backend SDL (hub-app.graphql) does not
// expose an `accounts` field on `HubApp` — same class of schema/backend drift as iam/user's
// `password` (see account.graphql.ts, user.graphql.ts): a relation the codegen would select given
// the YAML, that the CURRENT backend does not implement at the API layer. Excluded here to match
// the pre-regen state (no `accounts` selection existed before); flagged for follow-up alongside
// the other findings from this regen, not fixed at the schema/backend level here.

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

// Note: the `additionalApis` config in `cliter/hub/app.aurora.yaml` (toggle-favorite,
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
