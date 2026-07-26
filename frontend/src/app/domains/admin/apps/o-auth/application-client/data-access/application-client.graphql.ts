/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  application {
    id
    rowId
    code
    name
    isMaster
  }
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
`;

// default methods
export const paginationQuery = gql`
  query OAuthPaginateApplicationsClients(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: oAuthPaginateApplicationsClients(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query OAuthGetApplicationsClients($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: oAuthGetApplicationsClients(query: $query, constraint: $constraint) {
      applicationId
      clientId
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query OAuthFindApplicationClientById(
    $applicationId: ID
    $clientId: ID
    $constraint: QueryStatementInput
  ) {
    object: oAuthFindApplicationClientById(
      applicationId: $applicationId
      clientId: $clientId
      constraint: $constraint
    ) {
      applicationId
      clientId
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query OAuthFindApplicationClient($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: oAuthFindApplicationClient(query: $query, constraint: $constraint) {
      applicationId
      clientId
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation OAuthCreateApplicationClient (
    $payload: OAuthCreateApplicationClientInput!
  ) {
    oAuthCreateApplicationClient (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation OAuthCreateApplicationsClients($payload: [OAuthCreateApplicationClientInput]!) {
    oAuthCreateApplicationsClients(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation OAuthUpdateApplicationClientById (
    $payload: OAuthUpdateApplicationClientByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateApplicationClientById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation OAuthUpdateApplicationsClients (
    $payload: OAuthUpdateApplicationsClientsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateApplicationsClients (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation OAuthDeleteApplicationClientById (
    $applicationId: ID!
    $clientId: ID!
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteApplicationClientById (
      applicationId: $applicationId
      clientId: $clientId
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation OAuthDeleteApplicationsClients (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteApplicationsClients (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
