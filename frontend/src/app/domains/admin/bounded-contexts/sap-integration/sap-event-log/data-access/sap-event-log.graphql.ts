/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  eventId
  type
  time
  source
  payload
  status
  attempts
  lastAttemptAt
  connectionId
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query SapIntegrationPaginateSapEventLogs($query: QueryStatement, $constraint: QueryStatement) {
    pagination: sapIntegrationPaginateSapEventLogs(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query SapIntegrationGetSapEventLogs($query: QueryStatement, $constraint: QueryStatement) {
    objects: sapIntegrationGetSapEventLogs(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query SapIntegrationFindSapEventLogById($id: ID, $constraint: QueryStatement) {
    object: sapIntegrationFindSapEventLogById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query SapIntegrationFindSapEventLog($query: QueryStatement, $constraint: QueryStatement) {
    object: sapIntegrationFindSapEventLog(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation SapIntegrationCreateSapEventLog (
    $payload: SapIntegrationCreateSapEventLogInput!
  ) {
    sapIntegrationCreateSapEventLog (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation SapIntegrationCreateSapEventLogs($payload: [SapIntegrationCreateSapEventLogInput]!) {
    sapIntegrationCreateSapEventLogs(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation SapIntegrationUpdateSapEventLogById (
    $payload: SapIntegrationUpdateSapEventLogByIdInput!
    $constraint: QueryStatement
  ) {
    sapIntegrationUpdateSapEventLogById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation SapIntegrationUpdateSapEventLogs (
    $payload: SapIntegrationUpdateSapEventLogsInput!
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    sapIntegrationUpdateSapEventLogs (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation SapIntegrationDeleteSapEventLogById (
    $id: ID!
    $constraint: QueryStatement
  ) {
    sapIntegrationDeleteSapEventLogById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation SapIntegrationDeleteSapEventLogs (
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    sapIntegrationDeleteSapEventLogs (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
