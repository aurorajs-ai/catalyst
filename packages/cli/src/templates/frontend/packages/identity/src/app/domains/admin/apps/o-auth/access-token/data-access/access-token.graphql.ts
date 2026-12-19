/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type OAuthAccessTokenFieldsFragment,
  type OAuthDeleteAccessTokenByIdMutation,
  type OAuthDeleteAccessTokenByIdMutationVariables,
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
      isRevoked
      expiresAt
      refreshToken {
        id
        rowId
        tokenHash
        authorizationCodeId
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
