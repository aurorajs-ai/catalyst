/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/scope.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  code
  name
  roleIds
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query OAuthPaginateScopes($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: oAuthPaginateScopes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query OAuthGetScopes($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: oAuthGetScopes(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query OAuthFindScopeById($id: ID, $constraint: QueryStatementInput) {
    object: oAuthFindScopeById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query OAuthFindScope($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: oAuthFindScope(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation OAuthCreateScope (
    $payload: OAuthCreateScopeInput!
  ) {
    oAuthCreateScope (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation OAuthCreateScopes($payload: [OAuthCreateScopeInput]!) {
    oAuthCreateScopes(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation OAuthUpdateScopeById (
    $payload: OAuthUpdateScopeByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateScopeById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation OAuthUpdateScopes (
    $payload: OAuthUpdateScopesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateScopes (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation OAuthDeleteScopeById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteScopeById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation OAuthDeleteScopes (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteScopes (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
