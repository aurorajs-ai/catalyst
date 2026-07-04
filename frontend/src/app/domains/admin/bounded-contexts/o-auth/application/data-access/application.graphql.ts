/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  code
  name
  secret
  isMaster
  clients {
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
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query OAuthPaginateApplications($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: oAuthPaginateApplications(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query OAuthGetApplications($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: oAuthGetApplications(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query OAuthFindApplicationById($id: ID, $constraint: QueryStatementInput) {
    object: oAuthFindApplicationById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query OAuthFindApplication($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: oAuthFindApplication(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation OAuthCreateApplication (
    $payload: OAuthCreateApplicationInput!
  ) {
    oAuthCreateApplication (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation OAuthCreateApplications($payload: [OAuthCreateApplicationInput]!) {
    oAuthCreateApplications(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation OAuthUpdateApplicationById (
    $payload: OAuthUpdateApplicationByIdInput!
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateApplicationById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation OAuthUpdateApplications (
    $payload: OAuthUpdateApplicationsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthUpdateApplications (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation OAuthDeleteApplicationById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteApplicationById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation OAuthDeleteApplications (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    oAuthDeleteApplications (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
