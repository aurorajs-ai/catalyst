/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  code
  name
  description
  url
  icon
  color
  sort
  applicationId
  application {
    id
    rowId
    code
    name
    secret
    isMaster
  }
  isActive
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query HubPaginateApps($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: hubPaginateApps(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query HubGetApps($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: hubGetApps(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query HubFindAppById($id: ID, $constraint: QueryStatementInput) {
    object: hubFindAppById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query HubFindApp($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: hubFindApp(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation HubCreateApp (
    $payload: HubCreateAppInput!
  ) {
    hubCreateApp (
      payload: $payload
    ) {
      id
      ${fields}
      credentials {
        hubServerUrl
        code
        secret
        redirectUri
      }
    }
  }
`;

export const insertMutation = gql`
  mutation HubCreateApps($payload: [HubCreateAppInput]!) {
    hubCreateApps(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation HubUpdateAppById (
    $payload: HubUpdateAppByIdInput!
    $constraint: QueryStatementInput
  ) {
    hubUpdateAppById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation HubUpdateApps (
    $payload: HubUpdateAppsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    hubUpdateApps (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation HubDeleteAppById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    hubDeleteAppById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation HubDeleteApps (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    hubDeleteApps (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
