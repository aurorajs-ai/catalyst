/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  OAuthAccessTokenFieldsFragment,
  OAuthCreateAccessTokenMutation,
  OAuthCreateAccessTokenMutationVariables,
  OAuthCreateAccessTokensMutation,
  OAuthCreateAccessTokensMutationVariables,
  OAuthDeleteAccessTokenByIdMutation,
  OAuthDeleteAccessTokenByIdMutationVariables,
  OAuthDeleteAccessTokensMutation,
  OAuthDeleteAccessTokensMutationVariables,
  OAuthFindAccessTokenByIdQuery,
  OAuthFindAccessTokenByIdQueryVariables,
  OAuthFindAccessTokenQuery,
  OAuthFindAccessTokenQueryVariables,
  OAuthGetAccessTokensQuery,
  OAuthGetAccessTokensQueryVariables,
  OAuthPaginateAccessTokensQuery,
  OAuthPaginateAccessTokensQueryVariables,
  OAuthUpdateAccessTokenByIdMutation,
  OAuthUpdateAccessTokenByIdMutationVariables,
  OAuthUpdateAccessTokensMutation,
  OAuthUpdateAccessTokensMutationVariables,
} from '@src/src/app/aurora.types';

export const oAuthAccessTokenFields: TypedDocumentNode<
  OAuthAccessTokenFieldsFragment,
  unknown
> = gql`
  fragment OAuthAccessTokenFields on OAuthAccessToken {
    rowId
    clientId
    client {
      id
      rowId
      grantType
      scopeOptions
      name
      isMaster
      authUrl
      redirect
      accessTokenLifetimeSeconds
      refreshTokenLifetimeSeconds
      isActive
    }
    accountId
    token
    name
    isRevoked
    expiresAt
    refreshToken {
      id
      rowId
      token
      isRevoked
      expiresAt
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  OAuthPaginateAccessTokensQuery,
  OAuthPaginateAccessTokensQueryVariables
> = gql`
  query OAuthPaginateAccessTokens(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: oAuthPaginateAccessTokens(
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
  OAuthGetAccessTokensQuery,
  OAuthGetAccessTokensQueryVariables
> = gql`
  query OAuthGetAccessTokens(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: oAuthGetAccessTokens(query: $query, constraint: $constraint) {
      id
      ...OAuthAccessTokenFields
    }
  }
  ${oAuthAccessTokenFields}
`;

export const findByIdQuery: TypedDocumentNode<
  OAuthFindAccessTokenByIdQuery,
  OAuthFindAccessTokenByIdQueryVariables
> = gql`
  query OAuthFindAccessTokenById($id: ID, $constraint: QueryStatementInput) {
    object: oAuthFindAccessTokenById(id: $id, constraint: $constraint) {
      id
      ...OAuthAccessTokenFields
    }
  }
  ${oAuthAccessTokenFields}
`;

export const findQuery: TypedDocumentNode<
  OAuthFindAccessTokenQuery,
  OAuthFindAccessTokenQueryVariables
> = gql`
  query OAuthFindAccessToken(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: oAuthFindAccessToken(query: $query, constraint: $constraint) {
      id
      ...OAuthAccessTokenFields
    }
  }
  ${oAuthAccessTokenFields}
`;

export const createMutation: TypedDocumentNode<
  OAuthCreateAccessTokenMutation,
  OAuthCreateAccessTokenMutationVariables
> = gql`
  mutation OAuthCreateAccessToken($payload: OAuthCreateAccessTokenInput!) {
    oAuthCreateAccessToken(payload: $payload) {
      ...OAuthAccessTokenFields
    }
  }
  ${oAuthAccessTokenFields}
`;

export const insertMutation: TypedDocumentNode<
  OAuthCreateAccessTokensMutation,
  OAuthCreateAccessTokensMutationVariables
> = gql`
  mutation OAuthCreateAccessTokens($payload: [OAuthCreateAccessTokenInput]!) {
    oAuthCreateAccessTokens(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  OAuthUpdateAccessTokenByIdMutation,
  OAuthUpdateAccessTokenByIdMutationVariables
> = gql`
  mutation OAuthUpdateAccessTokenById(
    $payload: OAuthUpdateAccessTokenByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateAccessTokenById(payload: $payload, constraint: $constraint) {
      ...OAuthAccessTokenFields
    }
  }
  ${oAuthAccessTokenFields}
`;

export const updateMutation: TypedDocumentNode<
  OAuthUpdateAccessTokensMutation,
  OAuthUpdateAccessTokensMutationVariables
> = gql`
  mutation OAuthUpdateAccessTokens(
    $payload: OAuthUpdateAccessTokensInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateAccessTokens(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...OAuthAccessTokenFields
    }
  }
  ${oAuthAccessTokenFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  OAuthDeleteAccessTokenByIdMutation,
  OAuthDeleteAccessTokenByIdMutationVariables
> = gql`
  mutation OAuthDeleteAccessTokenById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteAccessTokenById(id: $id, constraint: $constraint) {
      ...OAuthAccessTokenFields
    }
  }
  ${oAuthAccessTokenFields}
`;

export const deleteMutation: TypedDocumentNode<
  OAuthDeleteAccessTokensMutation,
  OAuthDeleteAccessTokensMutationVariables
> = gql`
  mutation OAuthDeleteAccessTokens(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteAccessTokens(query: $query, constraint: $constraint) {
      ...OAuthAccessTokenFields
    }
  }
  ${oAuthAccessTokenFields}
`;
