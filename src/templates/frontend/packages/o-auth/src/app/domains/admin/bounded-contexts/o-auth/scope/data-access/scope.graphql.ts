/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/scope.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  OAuthCreateScopeMutation,
  OAuthCreateScopeMutationVariables,
  OAuthCreateScopesMutation,
  OAuthCreateScopesMutationVariables,
  OAuthDeleteScopeByIdMutation,
  OAuthDeleteScopeByIdMutationVariables,
  OAuthDeleteScopesMutation,
  OAuthDeleteScopesMutationVariables,
  OAuthFindScopeByIdQuery,
  OAuthFindScopeByIdQueryVariables,
  OAuthFindScopeQuery,
  OAuthFindScopeQueryVariables,
  OAuthGetScopesQuery,
  OAuthGetScopesQueryVariables,
  OAuthPaginateScopesQuery,
  OAuthPaginateScopesQueryVariables,
  OAuthScopeFieldsFragment,
  OAuthUpdateScopeByIdMutation,
  OAuthUpdateScopeByIdMutationVariables,
  OAuthUpdateScopesMutation,
  OAuthUpdateScopesMutationVariables,
} from '@src/src/app/aurora.types';

export const oAuthScopeFields: TypedDocumentNode<
  OAuthScopeFieldsFragment,
  unknown
> = gql`
  fragment OAuthScopeFields on OAuthScope {
    rowId
    code
    name
    roleIds
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  OAuthPaginateScopesQuery,
  OAuthPaginateScopesQueryVariables
> = gql`
  query OAuthPaginateScopes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: oAuthPaginateScopes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  OAuthGetScopesQuery,
  OAuthGetScopesQueryVariables
> = gql`
  query OAuthGetScopes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: oAuthGetScopes(query: $query, constraint: $constraint) {
      id
      ...OAuthScopeFields
    }
  }
  ${oAuthScopeFields}
`;

export const findByIdQuery: TypedDocumentNode<
  OAuthFindScopeByIdQuery,
  OAuthFindScopeByIdQueryVariables
> = gql`
  query OAuthFindScopeById($id: ID, $constraint: QueryStatementInput) {
    object: oAuthFindScopeById(id: $id, constraint: $constraint) {
      id
      ...OAuthScopeFields
    }
  }
  ${oAuthScopeFields}
`;

export const findQuery: TypedDocumentNode<
  OAuthFindScopeQuery,
  OAuthFindScopeQueryVariables
> = gql`
  query OAuthFindScope(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: oAuthFindScope(query: $query, constraint: $constraint) {
      id
      ...OAuthScopeFields
    }
  }
  ${oAuthScopeFields}
`;

export const createMutation: TypedDocumentNode<
  OAuthCreateScopeMutation,
  OAuthCreateScopeMutationVariables
> = gql`
  mutation OAuthCreateScope($payload: OAuthCreateScopeInput!) {
    oAuthCreateScope(payload: $payload) {
      ...OAuthScopeFields
    }
  }
  ${oAuthScopeFields}
`;

export const insertMutation: TypedDocumentNode<
  OAuthCreateScopesMutation,
  OAuthCreateScopesMutationVariables
> = gql`
  mutation OAuthCreateScopes($payload: [OAuthCreateScopeInput]!) {
    oAuthCreateScopes(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  OAuthUpdateScopeByIdMutation,
  OAuthUpdateScopeByIdMutationVariables
> = gql`
  mutation OAuthUpdateScopeById(
    $payload: OAuthUpdateScopeByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateScopeById(payload: $payload, constraint: $constraint) {
      ...OAuthScopeFields
    }
  }
  ${oAuthScopeFields}
`;

export const updateMutation: TypedDocumentNode<
  OAuthUpdateScopesMutation,
  OAuthUpdateScopesMutationVariables
> = gql`
  mutation OAuthUpdateScopes(
    $payload: OAuthUpdateScopesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateScopes(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...OAuthScopeFields
    }
  }
  ${oAuthScopeFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  OAuthDeleteScopeByIdMutation,
  OAuthDeleteScopeByIdMutationVariables
> = gql`
  mutation OAuthDeleteScopeById($id: ID!, $constraint: QueryStatementInput) {
    oAuthDeleteScopeById(id: $id, constraint: $constraint) {
      ...OAuthScopeFields
    }
  }
  ${oAuthScopeFields}
`;

export const deleteMutation: TypedDocumentNode<
  OAuthDeleteScopesMutation,
  OAuthDeleteScopesMutationVariables
> = gql`
  mutation OAuthDeleteScopes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteScopes(query: $query, constraint: $constraint) {
      ...OAuthScopeFields
    }
  }
  ${oAuthScopeFields}
`;
