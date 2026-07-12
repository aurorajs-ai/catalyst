/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  grantType
  applications {
    id
    rowId
    code
    name
    secret
    isMaster
  }
  scopeOptions
  name
  isMaster
  authUrl
  redirect
  accessTokenLifetimeSeconds
  refreshTokenLifetimeSeconds
  isActive
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query OAuthPaginateClients($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: oAuthPaginateClients(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query OAuthGetClients($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: oAuthGetClients(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query OAuthFindClientById($id: ID, $constraint: QueryStatementInput) {
    object: oAuthFindClientById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query OAuthFindClient($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: oAuthFindClient(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation OAuthCreateClient (
    $payload: OAuthCreateClientInput!
  ) {
    oAuthCreateClient (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation OAuthCreateClients($payload: [OAuthCreateClientInput]!) {
    oAuthCreateClients(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation OAuthUpdateClientById (
    $payload: OAuthUpdateClientByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateClientById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation OAuthUpdateClients (
    $payload: OAuthUpdateClientsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateClients (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation OAuthDeleteClientById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteClientById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation OAuthDeleteClients (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteClients (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
