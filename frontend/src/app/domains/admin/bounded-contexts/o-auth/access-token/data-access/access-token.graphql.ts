/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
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
`;

// default methods
export const paginationQuery = gql`
  query OAuthPaginateAccessTokens($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: oAuthPaginateAccessTokens(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query OAuthGetAccessTokens($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: oAuthGetAccessTokens(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query OAuthFindAccessTokenById($id: ID, $constraint: QueryStatementInput) {
    object: oAuthFindAccessTokenById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query OAuthFindAccessToken($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: oAuthFindAccessToken(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation OAuthCreateAccessToken (
    $payload: OAuthCreateAccessTokenInput!
  ) {
    oAuthCreateAccessToken (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation OAuthCreateAccessTokens($payload: [OAuthCreateAccessTokenInput]!) {
    oAuthCreateAccessTokens(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation OAuthUpdateAccessTokenById (
    $payload: OAuthUpdateAccessTokenByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateAccessTokenById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation OAuthUpdateAccessTokens (
    $payload: OAuthUpdateAccessTokensInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateAccessTokens (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation OAuthDeleteAccessTokenById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteAccessTokenById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation OAuthDeleteAccessTokens (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteAccessTokens (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
