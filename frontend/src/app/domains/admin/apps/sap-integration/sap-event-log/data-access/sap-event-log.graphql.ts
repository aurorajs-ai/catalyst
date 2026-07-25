/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type SapIntegrationCreateSapEventLogMutation,
  type SapIntegrationCreateSapEventLogMutationVariables,
  type SapIntegrationDeleteSapEventLogByIdMutation,
  type SapIntegrationDeleteSapEventLogByIdMutationVariables,
  type SapIntegrationDeleteSapEventLogsMutation,
  type SapIntegrationDeleteSapEventLogsMutationVariables,
  type SapIntegrationFindSapEventLogByIdQuery,
  type SapIntegrationFindSapEventLogByIdQueryVariables,
  type SapIntegrationFindSapEventLogQuery,
  type SapIntegrationFindSapEventLogQueryVariables,
  type SapIntegrationGetSapEventLogsQuery,
  type SapIntegrationGetSapEventLogsQueryVariables,
  type SapIntegrationPaginateSapEventLogsQuery,
  type SapIntegrationPaginateSapEventLogsQueryVariables,
  type SapIntegrationSapEventLogFieldsFragment,
  type SapIntegrationUpdateSapEventLogByIdMutation,
  type SapIntegrationUpdateSapEventLogByIdMutationVariables,
  type SapIntegrationUpdateSapEventLogsMutation,
  type SapIntegrationUpdateSapEventLogsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const sapIntegrationSapEventLogFields: TypedDocumentNode<
  SapIntegrationSapEventLogFieldsFragment,
  unknown
> = gql`
  fragment SapIntegrationSapEventLogFields on SapIntegrationSapEventLog {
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
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  SapIntegrationPaginateSapEventLogsQuery,
  SapIntegrationPaginateSapEventLogsQueryVariables
> = gql`
  query SapIntegrationPaginateSapEventLogs(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: sapIntegrationPaginateSapEventLogs(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  SapIntegrationGetSapEventLogsQuery,
  SapIntegrationGetSapEventLogsQueryVariables
> = gql`
  query SapIntegrationGetSapEventLogs(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: sapIntegrationGetSapEventLogs(query: $query, constraint: $constraint) {
      id
      ...SapIntegrationSapEventLogFields
    }
  }
  ${sapIntegrationSapEventLogFields}
`;

export const findByIdQuery: TypedDocumentNode<
  SapIntegrationFindSapEventLogByIdQuery,
  SapIntegrationFindSapEventLogByIdQueryVariables
> = gql`
  query SapIntegrationFindSapEventLogById($id: ID, $constraint: QueryStatementInput) {
    object: sapIntegrationFindSapEventLogById(id: $id, constraint: $constraint) {
      id
      ...SapIntegrationSapEventLogFields
    }
  }
  ${sapIntegrationSapEventLogFields}
`;

export const findQuery: TypedDocumentNode<
  SapIntegrationFindSapEventLogQuery,
  SapIntegrationFindSapEventLogQueryVariables
> = gql`
  query SapIntegrationFindSapEventLog(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: sapIntegrationFindSapEventLog(query: $query, constraint: $constraint) {
      id
      ...SapIntegrationSapEventLogFields
    }
  }
  ${sapIntegrationSapEventLogFields}
`;

export const createMutation: TypedDocumentNode<
  SapIntegrationCreateSapEventLogMutation,
  SapIntegrationCreateSapEventLogMutationVariables
> = gql`
  mutation SapIntegrationCreateSapEventLog($payload: SapIntegrationCreateSapEventLogInput!) {
    sapIntegrationCreateSapEventLog(payload: $payload) {
      ...SapIntegrationSapEventLogFields
    }
  }
  ${sapIntegrationSapEventLogFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  SapIntegrationUpdateSapEventLogByIdMutation,
  SapIntegrationUpdateSapEventLogByIdMutationVariables
> = gql`
  mutation SapIntegrationUpdateSapEventLogById(
    $payload: SapIntegrationUpdateSapEventLogByIdInput!
    $constraint: QueryStatementInput
  ) {
    sapIntegrationUpdateSapEventLogById(payload: $payload, constraint: $constraint) {
      ...SapIntegrationSapEventLogFields
    }
  }
  ${sapIntegrationSapEventLogFields}
`;

export const updateMutation: TypedDocumentNode<
  SapIntegrationUpdateSapEventLogsMutation,
  SapIntegrationUpdateSapEventLogsMutationVariables
> = gql`
  mutation SapIntegrationUpdateSapEventLogs(
    $payload: SapIntegrationUpdateSapEventLogsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    sapIntegrationUpdateSapEventLogs(payload: $payload, query: $query, constraint: $constraint) {
      ...SapIntegrationSapEventLogFields
    }
  }
  ${sapIntegrationSapEventLogFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  SapIntegrationDeleteSapEventLogByIdMutation,
  SapIntegrationDeleteSapEventLogByIdMutationVariables
> = gql`
  mutation SapIntegrationDeleteSapEventLogById($id: ID!, $constraint: QueryStatementInput) {
    sapIntegrationDeleteSapEventLogById(id: $id, constraint: $constraint) {
      ...SapIntegrationSapEventLogFields
    }
  }
  ${sapIntegrationSapEventLogFields}
`;

export const deleteMutation: TypedDocumentNode<
  SapIntegrationDeleteSapEventLogsMutation,
  SapIntegrationDeleteSapEventLogsMutationVariables
> = gql`
  mutation SapIntegrationDeleteSapEventLogs(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    sapIntegrationDeleteSapEventLogs(query: $query, constraint: $constraint) {
      ...SapIntegrationSapEventLogFields
    }
  }
  ${sapIntegrationSapEventLogFields}
`;
