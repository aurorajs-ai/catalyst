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
  query SapIntegrationPaginateSapEventLogs($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: sapIntegrationPaginateSapEventLogs(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query SapIntegrationGetSapEventLogs($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: sapIntegrationGetSapEventLogs(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query SapIntegrationFindSapEventLogById($id: ID, $constraint: QueryStatementInput) {
    object: sapIntegrationFindSapEventLogById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query SapIntegrationFindSapEventLog($query: QueryStatementInput, $constraint: QueryStatementInput) {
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
    $constraint: QueryStatementInput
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
    $query: QueryStatementInput
    $constraint: QueryStatementInput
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
    $constraint: QueryStatementInput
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
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    sapIntegrationDeleteSapEventLogs (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
