/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  HubAppAccountFieldsFragment,
  HubCreateAppAccountMutation,
  HubCreateAppAccountMutationVariables,
  HubCreateAppsAccountsMutation,
  HubCreateAppsAccountsMutationVariables,
  HubDeleteAppAccountByIdMutation,
  HubDeleteAppAccountByIdMutationVariables,
  HubDeleteAppsAccountsMutation,
  HubDeleteAppsAccountsMutationVariables,
  HubFindAppAccountByIdQuery,
  HubFindAppAccountByIdQueryVariables,
  HubFindAppAccountQuery,
  HubFindAppAccountQueryVariables,
  HubGetAppsAccountsQuery,
  HubGetAppsAccountsQueryVariables,
  HubPaginateAppsAccountsQuery,
  HubPaginateAppsAccountsQueryVariables,
  HubUpdateAppAccountByIdMutation,
  HubUpdateAppAccountByIdMutationVariables,
  HubUpdateAppsAccountsMutation,
  HubUpdateAppsAccountsMutationVariables,
} from '@src/src/app/aurora.types';

export const hubAppAccountFields: TypedDocumentNode<
  HubAppAccountFieldsFragment,
  unknown
> = gql`
  fragment HubAppAccountFields on HubAppAccount {
    app {
      id
      rowId
      code
      name
      description
      url
      icon
      color
      sort
      isActive
    }
    account {
      id
      rowId
      type
      code
      email
      username
      isActive
      tags
      scopes
      dApplicationCodes
      dPermissions
      dTenants
      meta
    }
    isFavorite
    sort
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  HubPaginateAppsAccountsQuery,
  HubPaginateAppsAccountsQueryVariables
> = gql`
  query HubPaginateAppsAccounts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: hubPaginateAppsAccounts(
      query: $query
      constraint: $constraint
    ) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  HubGetAppsAccountsQuery,
  HubGetAppsAccountsQueryVariables
> = gql`
  query HubGetAppsAccounts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: hubGetAppsAccounts(query: $query, constraint: $constraint) {
      appId
      accountId
      ...HubAppAccountFields
    }
  }
  ${hubAppAccountFields}
`;

export const findByIdQuery: TypedDocumentNode<
  HubFindAppAccountByIdQuery,
  HubFindAppAccountByIdQueryVariables
> = gql`
  query HubFindAppAccountById(
    $appId: ID
    $accountId: ID
    $constraint: QueryStatementInput
  ) {
    object: hubFindAppAccountById(
      appId: $appId
      accountId: $accountId
      constraint: $constraint
    ) {
      appId
      accountId
      ...HubAppAccountFields
    }
  }
  ${hubAppAccountFields}
`;

export const findQuery: TypedDocumentNode<
  HubFindAppAccountQuery,
  HubFindAppAccountQueryVariables
> = gql`
  query HubFindAppAccount(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: hubFindAppAccount(query: $query, constraint: $constraint) {
      appId
      accountId
      ...HubAppAccountFields
    }
  }
  ${hubAppAccountFields}
`;

export const createMutation: TypedDocumentNode<
  HubCreateAppAccountMutation,
  HubCreateAppAccountMutationVariables
> = gql`
  mutation HubCreateAppAccount($payload: HubCreateAppAccountInput!) {
    hubCreateAppAccount(payload: $payload) {
      ...HubAppAccountFields
    }
  }
  ${hubAppAccountFields}
`;

export const insertMutation: TypedDocumentNode<
  HubCreateAppsAccountsMutation,
  HubCreateAppsAccountsMutationVariables
> = gql`
  mutation HubCreateAppsAccounts($payload: [HubCreateAppAccountInput]!) {
    hubCreateAppsAccounts(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  HubUpdateAppAccountByIdMutation,
  HubUpdateAppAccountByIdMutationVariables
> = gql`
  mutation HubUpdateAppAccountById(
    $payload: HubUpdateAppAccountByIdInput!
    $constraint: QueryStatementInput
  ) {
    hubUpdateAppAccountById(payload: $payload, constraint: $constraint) {
      ...HubAppAccountFields
    }
  }
  ${hubAppAccountFields}
`;

export const updateMutation: TypedDocumentNode<
  HubUpdateAppsAccountsMutation,
  HubUpdateAppsAccountsMutationVariables
> = gql`
  mutation HubUpdateAppsAccounts(
    $payload: HubUpdateAppsAccountsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    hubUpdateAppsAccounts(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...HubAppAccountFields
    }
  }
  ${hubAppAccountFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  HubDeleteAppAccountByIdMutation,
  HubDeleteAppAccountByIdMutationVariables
> = gql`
  mutation HubDeleteAppAccountById(
    $appId: ID!
    $accountId: ID!
    $constraint: QueryStatementInput
  ) {
    hubDeleteAppAccountById(
      appId: $appId
      accountId: $accountId
      constraint: $constraint
    ) {
      ...HubAppAccountFields
    }
  }
  ${hubAppAccountFields}
`;

export const deleteMutation: TypedDocumentNode<
  HubDeleteAppsAccountsMutation,
  HubDeleteAppsAccountsMutationVariables
> = gql`
  mutation HubDeleteAppsAccounts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    hubDeleteAppsAccounts(query: $query, constraint: $constraint) {
      ...HubAppAccountFields
    }
  }
  ${hubAppAccountFields}
`;
