/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  OAuthCreateRefreshTokenMutation,
  OAuthCreateRefreshTokenMutationVariables,
  OAuthCreateRefreshTokensMutation,
  OAuthCreateRefreshTokensMutationVariables,
  OAuthDeleteRefreshTokenByIdMutation,
  OAuthDeleteRefreshTokenByIdMutationVariables,
  OAuthDeleteRefreshTokensMutation,
  OAuthDeleteRefreshTokensMutationVariables,
  OAuthFindRefreshTokenByIdQuery,
  OAuthFindRefreshTokenByIdQueryVariables,
  OAuthFindRefreshTokenQuery,
  OAuthFindRefreshTokenQueryVariables,
  OAuthGetRefreshTokensQuery,
  OAuthGetRefreshTokensQueryVariables,
  OAuthPaginateRefreshTokensQuery,
  OAuthPaginateRefreshTokensQueryVariables,
  OAuthRefreshTokenFieldsFragment,
  OAuthUpdateRefreshTokenByIdMutation,
  OAuthUpdateRefreshTokenByIdMutationVariables,
  OAuthUpdateRefreshTokensMutation,
  OAuthUpdateRefreshTokensMutationVariables,
} from '@src/src/app/aurora.types';

export const oAuthRefreshTokenFields: TypedDocumentNode<
  OAuthRefreshTokenFieldsFragment,
  unknown
> = gql`
  fragment OAuthRefreshTokenFields on OAuthRefreshToken {
    rowId
    accessTokenId
    token
    isRevoked
    expiresAt
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  OAuthPaginateRefreshTokensQuery,
  OAuthPaginateRefreshTokensQueryVariables
> = gql`
  query OAuthPaginateRefreshTokens(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: oAuthPaginateRefreshTokens(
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
  OAuthGetRefreshTokensQuery,
  OAuthGetRefreshTokensQueryVariables
> = gql`
  query OAuthGetRefreshTokens(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: oAuthGetRefreshTokens(query: $query, constraint: $constraint) {
      id
      ...OAuthRefreshTokenFields
    }
  }
  ${oAuthRefreshTokenFields}
`;

export const findByIdQuery: TypedDocumentNode<
  OAuthFindRefreshTokenByIdQuery,
  OAuthFindRefreshTokenByIdQueryVariables
> = gql`
  query OAuthFindRefreshTokenById($id: ID, $constraint: QueryStatementInput) {
    object: oAuthFindRefreshTokenById(id: $id, constraint: $constraint) {
      id
      ...OAuthRefreshTokenFields
    }
  }
  ${oAuthRefreshTokenFields}
`;

export const findQuery: TypedDocumentNode<
  OAuthFindRefreshTokenQuery,
  OAuthFindRefreshTokenQueryVariables
> = gql`
  query OAuthFindRefreshToken(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: oAuthFindRefreshToken(query: $query, constraint: $constraint) {
      id
      ...OAuthRefreshTokenFields
    }
  }
  ${oAuthRefreshTokenFields}
`;

export const createMutation: TypedDocumentNode<
  OAuthCreateRefreshTokenMutation,
  OAuthCreateRefreshTokenMutationVariables
> = gql`
  mutation OAuthCreateRefreshToken($payload: OAuthCreateRefreshTokenInput!) {
    oAuthCreateRefreshToken(payload: $payload) {
      ...OAuthRefreshTokenFields
    }
  }
  ${oAuthRefreshTokenFields}
`;

export const insertMutation: TypedDocumentNode<
  OAuthCreateRefreshTokensMutation,
  OAuthCreateRefreshTokensMutationVariables
> = gql`
  mutation OAuthCreateRefreshTokens($payload: [OAuthCreateRefreshTokenInput]!) {
    oAuthCreateRefreshTokens(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  OAuthUpdateRefreshTokenByIdMutation,
  OAuthUpdateRefreshTokenByIdMutationVariables
> = gql`
  mutation OAuthUpdateRefreshTokenById(
    $payload: OAuthUpdateRefreshTokenByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateRefreshTokenById(payload: $payload, constraint: $constraint) {
      ...OAuthRefreshTokenFields
    }
  }
  ${oAuthRefreshTokenFields}
`;

export const updateMutation: TypedDocumentNode<
  OAuthUpdateRefreshTokensMutation,
  OAuthUpdateRefreshTokensMutationVariables
> = gql`
  mutation OAuthUpdateRefreshTokens(
    $payload: OAuthUpdateRefreshTokensInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateRefreshTokens(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...OAuthRefreshTokenFields
    }
  }
  ${oAuthRefreshTokenFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  OAuthDeleteRefreshTokenByIdMutation,
  OAuthDeleteRefreshTokenByIdMutationVariables
> = gql`
  mutation OAuthDeleteRefreshTokenById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteRefreshTokenById(id: $id, constraint: $constraint) {
      ...OAuthRefreshTokenFields
    }
  }
  ${oAuthRefreshTokenFields}
`;

export const deleteMutation: TypedDocumentNode<
  OAuthDeleteRefreshTokensMutation,
  OAuthDeleteRefreshTokensMutationVariables
> = gql`
  mutation OAuthDeleteRefreshTokens(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteRefreshTokens(query: $query, constraint: $constraint) {
      ...OAuthRefreshTokenFields
    }
  }
  ${oAuthRefreshTokenFields}
`;
