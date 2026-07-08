/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  accessTokenId
  token
  isRevoked
  expiresAt
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query OAuthPaginateRefreshTokens($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: oAuthPaginateRefreshTokens(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query OAuthGetRefreshTokens($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: oAuthGetRefreshTokens(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query OAuthFindRefreshTokenById($id: ID, $constraint: QueryStatementInput) {
    object: oAuthFindRefreshTokenById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query OAuthFindRefreshToken($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: oAuthFindRefreshToken(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation OAuthCreateRefreshToken (
    $payload: OAuthCreateRefreshTokenInput!
  ) {
    oAuthCreateRefreshToken (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation OAuthCreateRefreshTokens($payload: [OAuthCreateRefreshTokenInput]!) {
    oAuthCreateRefreshTokens(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation OAuthUpdateRefreshTokenById (
    $payload: OAuthUpdateRefreshTokenByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateRefreshTokenById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation OAuthUpdateRefreshTokens (
    $payload: OAuthUpdateRefreshTokensInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateRefreshTokens (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation OAuthDeleteRefreshTokenById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteRefreshTokenById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation OAuthDeleteRefreshTokens (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteRefreshTokens (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
