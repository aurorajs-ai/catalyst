/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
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
