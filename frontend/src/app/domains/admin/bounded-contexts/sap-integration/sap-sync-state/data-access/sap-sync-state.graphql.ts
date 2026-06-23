/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  connectionId
  entityType
  lastSyncAt
  processedCount
  failedCount
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query SapIntegrationPaginateSapSyncStates($query: QueryStatement, $constraint: QueryStatement) {
    pagination: sapIntegrationPaginateSapSyncStates(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query SapIntegrationGetSapSyncStates($query: QueryStatement, $constraint: QueryStatement) {
    objects: sapIntegrationGetSapSyncStates(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query SapIntegrationFindSapSyncStateById($id: ID, $constraint: QueryStatement) {
    object: sapIntegrationFindSapSyncStateById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query SapIntegrationFindSapSyncState($query: QueryStatement, $constraint: QueryStatement) {
    object: sapIntegrationFindSapSyncState(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation SapIntegrationCreateSapSyncState (
    $payload: SapIntegrationCreateSapSyncStateInput!
  ) {
    sapIntegrationCreateSapSyncState (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation SapIntegrationCreateSapSyncStates($payload: [SapIntegrationCreateSapSyncStateInput]!) {
    sapIntegrationCreateSapSyncStates(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation SapIntegrationUpdateSapSyncStateById (
    $payload: SapIntegrationUpdateSapSyncStateByIdInput!
    $constraint: QueryStatement
  ) {
    sapIntegrationUpdateSapSyncStateById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation SapIntegrationUpdateSapSyncStates (
    $payload: SapIntegrationUpdateSapSyncStatesInput!
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    sapIntegrationUpdateSapSyncStates (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation SapIntegrationDeleteSapSyncStateById (
    $id: ID!
    $constraint: QueryStatement
  ) {
    sapIntegrationDeleteSapSyncStateById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation SapIntegrationDeleteSapSyncStates (
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    sapIntegrationDeleteSapSyncStates (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
