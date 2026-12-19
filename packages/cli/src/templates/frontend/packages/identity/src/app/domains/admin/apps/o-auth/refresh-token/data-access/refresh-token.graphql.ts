/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type OAuthDeleteRefreshTokenByIdMutation,
  type OAuthDeleteRefreshTokenByIdMutationVariables,
  type OAuthPaginateRefreshTokensQuery,
  type OAuthPaginateRefreshTokensQueryVariables,
  type OAuthRefreshTokenFieldsFragment,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const oAuthRefreshTokenFields: TypedDocumentNode<OAuthRefreshTokenFieldsFragment, unknown> =
  gql`
    fragment OAuthRefreshTokenFields on OAuthRefreshToken {
      rowId
      accessTokenId
      accessToken {
        id
        rowId
        accountId
        isRevoked
        expiresAt
      }
      tokenHash
      authorizationCodeId
      authorizationCode {
        id
        rowId
        code
        accountId
        redirectUri
        scopes
        codeChallenge
        codeChallengeMethod
        resource
        expiresAt
        isUsed
      }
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
  query OAuthPaginateRefreshTokens($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: oAuthPaginateRefreshTokens(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const deleteByIdMutation: TypedDocumentNode<
  OAuthDeleteRefreshTokenByIdMutation,
  OAuthDeleteRefreshTokenByIdMutationVariables
> = gql`
  mutation OAuthDeleteRefreshTokenById($id: ID!, $constraint: QueryStatementInput) {
    oAuthDeleteRefreshTokenById(id: $id, constraint: $constraint) {
      ...OAuthRefreshTokenFields
    }
  }
  ${oAuthRefreshTokenFields}
`;
