/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type SapIntegrationCreateSapSyncErrorMutation,
  type SapIntegrationCreateSapSyncErrorMutationVariables,
  type SapIntegrationDeleteSapSyncErrorByIdMutation,
  type SapIntegrationDeleteSapSyncErrorByIdMutationVariables,
  type SapIntegrationDeleteSapSyncErrorsMutation,
  type SapIntegrationDeleteSapSyncErrorsMutationVariables,
  type SapIntegrationFindSapSyncErrorByIdQuery,
  type SapIntegrationFindSapSyncErrorByIdQueryVariables,
  type SapIntegrationFindSapSyncErrorQuery,
  type SapIntegrationFindSapSyncErrorQueryVariables,
  type SapIntegrationGetSapSyncErrorsQuery,
  type SapIntegrationGetSapSyncErrorsQueryVariables,
  type SapIntegrationPaginateSapSyncErrorsQuery,
  type SapIntegrationPaginateSapSyncErrorsQueryVariables,
  type SapIntegrationSapSyncErrorFieldsFragment,
  type SapIntegrationUpdateSapSyncErrorByIdMutation,
  type SapIntegrationUpdateSapSyncErrorByIdMutationVariables,
  type SapIntegrationUpdateSapSyncErrorsMutation,
  type SapIntegrationUpdateSapSyncErrorsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const sapIntegrationSapSyncErrorFields: TypedDocumentNode<
  SapIntegrationSapSyncErrorFieldsFragment,
  unknown
> = gql`
  fragment SapIntegrationSapSyncErrorFields on SapIntegrationSapSyncError {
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
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  SapIntegrationPaginateSapSyncErrorsQuery,
  SapIntegrationPaginateSapSyncErrorsQueryVariables
> = gql`
  query SapIntegrationPaginateSapSyncErrors(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: sapIntegrationPaginateSapSyncErrors(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  SapIntegrationGetSapSyncErrorsQuery,
  SapIntegrationGetSapSyncErrorsQueryVariables
> = gql`
  query SapIntegrationGetSapSyncErrors(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: sapIntegrationGetSapSyncErrors(query: $query, constraint: $constraint) {
      id
      ...SapIntegrationSapSyncErrorFields
    }
  }
  ${sapIntegrationSapSyncErrorFields}
`;

export const findByIdQuery: TypedDocumentNode<
  SapIntegrationFindSapSyncErrorByIdQuery,
  SapIntegrationFindSapSyncErrorByIdQueryVariables
> = gql`
  query SapIntegrationFindSapSyncErrorById($id: ID, $constraint: QueryStatementInput) {
    object: sapIntegrationFindSapSyncErrorById(id: $id, constraint: $constraint) {
      id
      ...SapIntegrationSapSyncErrorFields
    }
  }
  ${sapIntegrationSapSyncErrorFields}
`;

export const findQuery: TypedDocumentNode<
  SapIntegrationFindSapSyncErrorQuery,
  SapIntegrationFindSapSyncErrorQueryVariables
> = gql`
  query SapIntegrationFindSapSyncError(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: sapIntegrationFindSapSyncError(query: $query, constraint: $constraint) {
      id
      ...SapIntegrationSapSyncErrorFields
    }
  }
  ${sapIntegrationSapSyncErrorFields}
`;

export const createMutation: TypedDocumentNode<
  SapIntegrationCreateSapSyncErrorMutation,
  SapIntegrationCreateSapSyncErrorMutationVariables
> = gql`
  mutation SapIntegrationCreateSapSyncError($payload: SapIntegrationCreateSapSyncErrorInput!) {
    sapIntegrationCreateSapSyncError(payload: $payload) {
      ...SapIntegrationSapSyncErrorFields
    }
  }
  ${sapIntegrationSapSyncErrorFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  SapIntegrationUpdateSapSyncErrorByIdMutation,
  SapIntegrationUpdateSapSyncErrorByIdMutationVariables
> = gql`
  mutation SapIntegrationUpdateSapSyncErrorById(
    $payload: SapIntegrationUpdateSapSyncErrorByIdInput!
    $constraint: QueryStatementInput
  ) {
    sapIntegrationUpdateSapSyncErrorById(payload: $payload, constraint: $constraint) {
      ...SapIntegrationSapSyncErrorFields
    }
  }
  ${sapIntegrationSapSyncErrorFields}
`;

export const updateMutation: TypedDocumentNode<
  SapIntegrationUpdateSapSyncErrorsMutation,
  SapIntegrationUpdateSapSyncErrorsMutationVariables
> = gql`
  mutation SapIntegrationUpdateSapSyncErrors(
    $payload: SapIntegrationUpdateSapSyncErrorsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    sapIntegrationUpdateSapSyncErrors(payload: $payload, query: $query, constraint: $constraint) {
      ...SapIntegrationSapSyncErrorFields
    }
  }
  ${sapIntegrationSapSyncErrorFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  SapIntegrationDeleteSapSyncErrorByIdMutation,
  SapIntegrationDeleteSapSyncErrorByIdMutationVariables
> = gql`
  mutation SapIntegrationDeleteSapSyncErrorById($id: ID!, $constraint: QueryStatementInput) {
    sapIntegrationDeleteSapSyncErrorById(id: $id, constraint: $constraint) {
      ...SapIntegrationSapSyncErrorFields
    }
  }
  ${sapIntegrationSapSyncErrorFields}
`;

export const deleteMutation: TypedDocumentNode<
  SapIntegrationDeleteSapSyncErrorsMutation,
  SapIntegrationDeleteSapSyncErrorsMutationVariables
> = gql`
  mutation SapIntegrationDeleteSapSyncErrors(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    sapIntegrationDeleteSapSyncErrors(query: $query, constraint: $constraint) {
      ...SapIntegrationSapSyncErrorFields
    }
  }
  ${sapIntegrationSapSyncErrorFields}
`;
