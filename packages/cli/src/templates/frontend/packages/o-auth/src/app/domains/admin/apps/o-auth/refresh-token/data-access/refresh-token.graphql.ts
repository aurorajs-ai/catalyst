/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type OAuthDeleteRefreshTokenByIdMutation,
  type OAuthDeleteRefreshTokenByIdMutationVariables,
  type OAuthFindRefreshTokenByIdQuery,
  type OAuthFindRefreshTokenByIdQueryVariables,
  type OAuthFindRefreshTokenQuery,
  type OAuthFindRefreshTokenQueryVariables,
  type OAuthGetRefreshTokensQuery,
  type OAuthGetRefreshTokensQueryVariables,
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
        name
        isRevoked
        expiresAt
        # SECURITY: token (el propio access token) omitido a propósito (credencial
        # sensible) — NO re-añadir al aceptar el .origin; el template lo re-propone
        # en cada regen.
      }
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
  query OAuthPaginateRefreshTokens($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: oAuthPaginateRefreshTokens(query: $query, constraint: $constraint) {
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
  query OAuthGetRefreshTokens($query: QueryStatementInput, $constraint: QueryStatementInput) {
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
  query OAuthFindRefreshToken($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: oAuthFindRefreshToken(query: $query, constraint: $constraint) {
      id
      ...OAuthRefreshTokenFields
    }
  }
  ${oAuthRefreshTokenFields}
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
