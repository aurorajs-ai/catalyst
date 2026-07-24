/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  OAuthAuthorizationCodeFieldsFragment,
  OAuthCreateAuthorizationCodeMutation,
  OAuthCreateAuthorizationCodeMutationVariables,
  OAuthCreateAuthorizationCodesMutation,
  OAuthCreateAuthorizationCodesMutationVariables,
  OAuthDeleteAuthorizationCodeByIdMutation,
  OAuthDeleteAuthorizationCodeByIdMutationVariables,
  OAuthDeleteAuthorizationCodesMutation,
  OAuthDeleteAuthorizationCodesMutationVariables,
  OAuthFindAuthorizationCodeByIdQuery,
  OAuthFindAuthorizationCodeByIdQueryVariables,
  OAuthFindAuthorizationCodeQuery,
  OAuthFindAuthorizationCodeQueryVariables,
  OAuthGetAuthorizationCodesQuery,
  OAuthGetAuthorizationCodesQueryVariables,
  OAuthPaginateAuthorizationCodesQuery,
  OAuthPaginateAuthorizationCodesQueryVariables,
  OAuthUpdateAuthorizationCodeByIdMutation,
  OAuthUpdateAuthorizationCodeByIdMutationVariables,
  OAuthUpdateAuthorizationCodesMutation,
  OAuthUpdateAuthorizationCodesMutationVariables,
} from '@src/src/app/aurora.types';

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
    pagination: oAuthPaginateAuthorizationCodes(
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
  OAuthGetAuthorizationCodesQuery,
  OAuthGetAuthorizationCodesQueryVariables
> = gql`
  query OAuthGetAuthorizationCodes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: oAuthGetAuthorizationCodes(
      query: $query
      constraint: $constraint
    ) {
      id
      ...OAuthAuthorizationCodeFields
    }
  }
  ${oAuthAuthorizationCodeFields}
`;

export const findByIdQuery: TypedDocumentNode<
  OAuthFindAuthorizationCodeByIdQuery,
  OAuthFindAuthorizationCodeByIdQueryVariables
> = gql`
  query OAuthFindAuthorizationCodeById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: oAuthFindAuthorizationCodeById(id: $id, constraint: $constraint) {
      id
      ...OAuthAuthorizationCodeFields
    }
  }
  ${oAuthAuthorizationCodeFields}
`;

export const findQuery: TypedDocumentNode<
  OAuthFindAuthorizationCodeQuery,
  OAuthFindAuthorizationCodeQueryVariables
> = gql`
  query OAuthFindAuthorizationCode(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: oAuthFindAuthorizationCode(query: $query, constraint: $constraint) {
      id
      ...OAuthAuthorizationCodeFields
    }
  }
  ${oAuthAuthorizationCodeFields}
`;

export const createMutation: TypedDocumentNode<
  OAuthCreateAuthorizationCodeMutation,
  OAuthCreateAuthorizationCodeMutationVariables
> = gql`
  mutation OAuthCreateAuthorizationCode(
    $payload: OAuthCreateAuthorizationCodeInput!
  ) {
    oAuthCreateAuthorizationCode(payload: $payload) {
      ...OAuthAuthorizationCodeFields
    }
  }
  ${oAuthAuthorizationCodeFields}
`;

export const insertMutation: TypedDocumentNode<
  OAuthCreateAuthorizationCodesMutation,
  OAuthCreateAuthorizationCodesMutationVariables
> = gql`
  mutation OAuthCreateAuthorizationCodes(
    $payload: [OAuthCreateAuthorizationCodeInput]!
  ) {
    oAuthCreateAuthorizationCodes(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  OAuthUpdateAuthorizationCodeByIdMutation,
  OAuthUpdateAuthorizationCodeByIdMutationVariables
> = gql`
  mutation OAuthUpdateAuthorizationCodeById(
    $payload: OAuthUpdateAuthorizationCodeByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateAuthorizationCodeById(
      payload: $payload
      constraint: $constraint
    ) {
      ...OAuthAuthorizationCodeFields
    }
  }
  ${oAuthAuthorizationCodeFields}
`;

export const updateMutation: TypedDocumentNode<
  OAuthUpdateAuthorizationCodesMutation,
  OAuthUpdateAuthorizationCodesMutationVariables
> = gql`
  mutation OAuthUpdateAuthorizationCodes(
    $payload: OAuthUpdateAuthorizationCodesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateAuthorizationCodes(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...OAuthAuthorizationCodeFields
    }
  }
  ${oAuthAuthorizationCodeFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  OAuthDeleteAuthorizationCodeByIdMutation,
  OAuthDeleteAuthorizationCodeByIdMutationVariables
> = gql`
  mutation OAuthDeleteAuthorizationCodeById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteAuthorizationCodeById(id: $id, constraint: $constraint) {
      ...OAuthAuthorizationCodeFields
    }
  }
  ${oAuthAuthorizationCodeFields}
`;

export const deleteMutation: TypedDocumentNode<
  OAuthDeleteAuthorizationCodesMutation,
  OAuthDeleteAuthorizationCodesMutationVariables
> = gql`
  mutation OAuthDeleteAuthorizationCodes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteAuthorizationCodes(query: $query, constraint: $constraint) {
      ...OAuthAuthorizationCodeFields
    }
  }
  ${oAuthAuthorizationCodeFields}
`;
