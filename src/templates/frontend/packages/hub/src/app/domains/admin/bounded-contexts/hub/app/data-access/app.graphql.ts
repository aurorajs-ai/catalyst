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
  query HubPaginateApps($query: QueryStatement, $constraint: QueryStatement) {
    pagination: hubPaginateApps(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query HubGetApps($query: QueryStatement, $constraint: QueryStatement) {
    objects: hubGetApps(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query HubFindAppById($id: ID, $constraint: QueryStatement) {
    object: hubFindAppById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query HubFindApp($query: QueryStatement, $constraint: QueryStatement) {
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
    $constraint: QueryStatement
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
    $query: QueryStatement
    $constraint: QueryStatement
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
    $constraint: QueryStatement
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
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    hubDeleteApps (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
