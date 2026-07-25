/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/scope.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type OAuthCreateScopeMutation,
  type OAuthCreateScopeMutationVariables,
  type OAuthDeleteScopeByIdMutation,
  type OAuthDeleteScopeByIdMutationVariables,
  type OAuthFindScopeByIdQuery,
  type OAuthFindScopeByIdQueryVariables,
  type OAuthFindScopeQuery,
  type OAuthFindScopeQueryVariables,
  type OAuthGetScopesQuery,
  type OAuthGetScopesQueryVariables,
  type OAuthPaginateScopesQuery,
  type OAuthPaginateScopesQueryVariables,
  type OAuthScopeFieldsFragment,
  type OAuthUpdateScopeByIdMutation,
  type OAuthUpdateScopeByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const oAuthScopeFields: TypedDocumentNode<OAuthScopeFieldsFragment, unknown> = gql`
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
  query OAuthPaginateScopes($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: oAuthPaginateScopes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<OAuthGetScopesQuery, OAuthGetScopesQueryVariables> = gql`
  query OAuthGetScopes($query: QueryStatementInput, $constraint: QueryStatementInput) {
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

export const findQuery: TypedDocumentNode<OAuthFindScopeQuery, OAuthFindScopeQueryVariables> = gql`
  query OAuthFindScope($query: QueryStatementInput, $constraint: QueryStatementInput) {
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
