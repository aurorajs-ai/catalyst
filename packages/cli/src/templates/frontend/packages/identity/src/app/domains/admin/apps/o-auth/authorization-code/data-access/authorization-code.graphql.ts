/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type OAuthAuthorizationCodeFieldsFragment,
  type OAuthDeleteAuthorizationCodeByIdMutation,
  type OAuthDeleteAuthorizationCodeByIdMutationVariables,
  type OAuthFindAuthorizationCodeByIdQuery,
  type OAuthFindAuthorizationCodeByIdQueryVariables,
  type OAuthPaginateAuthorizationCodesQuery,
  type OAuthPaginateAuthorizationCodesQueryVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const oAuthAuthorizationCodeFields: TypedDocumentNode<
  OAuthAuthorizationCodeFieldsFragment,
  unknown
> = gql`
  fragment OAuthAuthorizationCodeFields on OAuthAuthorizationCode {
    rowId
    code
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
    redirectUri
    scopes
    codeChallenge
    codeChallengeMethod
    expiresAt
    isUsed
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  OAuthPaginateAuthorizationCodesQuery,
  OAuthPaginateAuthorizationCodesQueryVariables
> = gql`
  query OAuthPaginateAuthorizationCodes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: oAuthPaginateAuthorizationCodes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const findByIdQuery: TypedDocumentNode<
  OAuthFindAuthorizationCodeByIdQuery,
  OAuthFindAuthorizationCodeByIdQueryVariables
> = gql`
  query OAuthFindAuthorizationCodeById($id: ID, $constraint: QueryStatementInput) {
    object: oAuthFindAuthorizationCodeById(id: $id, constraint: $constraint) {
      id
      ...OAuthAuthorizationCodeFields
    }
  }
  ${oAuthAuthorizationCodeFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  OAuthDeleteAuthorizationCodeByIdMutation,
  OAuthDeleteAuthorizationCodeByIdMutationVariables
> = gql`
  mutation OAuthDeleteAuthorizationCodeById($id: ID!, $constraint: QueryStatementInput) {
    oAuthDeleteAuthorizationCodeById(id: $id, constraint: $constraint) {
      ...OAuthAuthorizationCodeFields
    }
  }
  ${oAuthAuthorizationCodeFields}
`;
