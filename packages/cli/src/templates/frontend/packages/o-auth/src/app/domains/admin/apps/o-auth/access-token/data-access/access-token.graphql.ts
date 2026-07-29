/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type OAuthAccessTokenFieldsFragment,
  type OAuthDeleteAccessTokenByIdMutation,
  type OAuthDeleteAccessTokenByIdMutationVariables,
  type OAuthFindAccessTokenByIdQuery,
  type OAuthFindAccessTokenByIdQueryVariables,
  type OAuthFindAccessTokenQuery,
  type OAuthFindAccessTokenQueryVariables,
  type OAuthGetAccessTokensQuery,
  type OAuthGetAccessTokensQueryVariables,
  type OAuthPaginateAccessTokensQuery,
  type OAuthPaginateAccessTokensQueryVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const oAuthAccessTokenFields: TypedDocumentNode<OAuthAccessTokenFieldsFragment, unknown> =
  gql`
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
  query OAuthPaginateAccessTokens($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: oAuthPaginateAccessTokens(query: $query, constraint: $constraint) {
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
  query OAuthGetAccessTokens($query: QueryStatementInput, $constraint: QueryStatementInput) {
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
  query OAuthFindAccessToken($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: oAuthFindAccessToken(query: $query, constraint: $constraint) {
      id
      ...OAuthAccessTokenFields
    }
  }
  ${oAuthAccessTokenFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  OAuthDeleteAccessTokenByIdMutation,
  OAuthDeleteAccessTokenByIdMutationVariables
> = gql`
  mutation OAuthDeleteAccessTokenById($id: ID!, $constraint: QueryStatementInput) {
    oAuthDeleteAccessTokenById(id: $id, constraint: $constraint) {
      ...OAuthAccessTokenFields
    }
  }
  ${oAuthAccessTokenFields}
`;
