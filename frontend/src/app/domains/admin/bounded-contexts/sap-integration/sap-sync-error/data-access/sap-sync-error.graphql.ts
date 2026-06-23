/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  source
  entityType
  entityKey
  stage
  errorMessage
  payload
  eventId
  connectionId
  occurredAt
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query SapIntegrationPaginateSapSyncErrors($query: QueryStatement, $constraint: QueryStatement) {
    pagination: sapIntegrationPaginateSapSyncErrors(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query SapIntegrationGetSapSyncErrors($query: QueryStatement, $constraint: QueryStatement) {
    objects: sapIntegrationGetSapSyncErrors(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query SapIntegrationFindSapSyncErrorById($id: ID, $constraint: QueryStatement) {
    object: sapIntegrationFindSapSyncErrorById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query SapIntegrationFindSapSyncError($query: QueryStatement, $constraint: QueryStatement) {
    object: sapIntegrationFindSapSyncError(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation SapIntegrationCreateSapSyncError (
    $payload: SapIntegrationCreateSapSyncErrorInput!
  ) {
    sapIntegrationCreateSapSyncError (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation SapIntegrationCreateSapSyncErrors($payload: [SapIntegrationCreateSapSyncErrorInput]!) {
    sapIntegrationCreateSapSyncErrors(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation SapIntegrationUpdateSapSyncErrorById (
    $payload: SapIntegrationUpdateSapSyncErrorByIdInput!
    $constraint: QueryStatement
  ) {
    sapIntegrationUpdateSapSyncErrorById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation SapIntegrationUpdateSapSyncErrors (
    $payload: SapIntegrationUpdateSapSyncErrorsInput!
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    sapIntegrationUpdateSapSyncErrors (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation SapIntegrationDeleteSapSyncErrorById (
    $id: ID!
    $constraint: QueryStatement
  ) {
    sapIntegrationDeleteSapSyncErrorById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation SapIntegrationDeleteSapSyncErrors (
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    sapIntegrationDeleteSapSyncErrors (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
