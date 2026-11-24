/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type SapIntegrationCreateSapSyncStateMutation,
  type SapIntegrationCreateSapSyncStateMutationVariables,
  type SapIntegrationDeleteSapSyncStateByIdMutation,
  type SapIntegrationDeleteSapSyncStateByIdMutationVariables,
  type SapIntegrationDeleteSapSyncStatesMutation,
  type SapIntegrationDeleteSapSyncStatesMutationVariables,
  type SapIntegrationFindSapSyncStateByIdQuery,
  type SapIntegrationFindSapSyncStateByIdQueryVariables,
  type SapIntegrationFindSapSyncStateQuery,
  type SapIntegrationFindSapSyncStateQueryVariables,
  type SapIntegrationGetSapSyncStatesQuery,
  type SapIntegrationGetSapSyncStatesQueryVariables,
  type SapIntegrationPaginateSapSyncStatesQuery,
  type SapIntegrationPaginateSapSyncStatesQueryVariables,
  type SapIntegrationSapSyncStateFieldsFragment,
  type SapIntegrationUpdateSapSyncStateByIdMutation,
  type SapIntegrationUpdateSapSyncStateByIdMutationVariables,
  type SapIntegrationUpdateSapSyncStatesMutation,
  type SapIntegrationUpdateSapSyncStatesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const sapIntegrationSapSyncStateFields: TypedDocumentNode<
  SapIntegrationSapSyncStateFieldsFragment,
  unknown
> = gql`
  fragment SapIntegrationSapSyncStateFields on SapIntegrationSapSyncState {
    rowId
    connectionId
    entityType
    lastSyncAt
    processedCount
    failedCount
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  SapIntegrationPaginateSapSyncStatesQuery,
  SapIntegrationPaginateSapSyncStatesQueryVariables
> = gql`
  query SapIntegrationPaginateSapSyncStates(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: sapIntegrationPaginateSapSyncStates(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  SapIntegrationGetSapSyncStatesQuery,
  SapIntegrationGetSapSyncStatesQueryVariables
> = gql`
  query SapIntegrationGetSapSyncStates(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: sapIntegrationGetSapSyncStates(query: $query, constraint: $constraint) {
      id
      ...SapIntegrationSapSyncStateFields
    }
  }
  ${sapIntegrationSapSyncStateFields}
`;

export const findByIdQuery: TypedDocumentNode<
  SapIntegrationFindSapSyncStateByIdQuery,
  SapIntegrationFindSapSyncStateByIdQueryVariables
> = gql`
  query SapIntegrationFindSapSyncStateById($id: ID, $constraint: QueryStatementInput) {
    object: sapIntegrationFindSapSyncStateById(id: $id, constraint: $constraint) {
      id
      ...SapIntegrationSapSyncStateFields
    }
  }
  ${sapIntegrationSapSyncStateFields}
`;

export const findQuery: TypedDocumentNode<
  SapIntegrationFindSapSyncStateQuery,
  SapIntegrationFindSapSyncStateQueryVariables
> = gql`
  query SapIntegrationFindSapSyncState(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: sapIntegrationFindSapSyncState(query: $query, constraint: $constraint) {
      id
      ...SapIntegrationSapSyncStateFields
    }
  }
  ${sapIntegrationSapSyncStateFields}
`;

export const createMutation: TypedDocumentNode<
  SapIntegrationCreateSapSyncStateMutation,
  SapIntegrationCreateSapSyncStateMutationVariables
> = gql`
  mutation SapIntegrationCreateSapSyncState($payload: SapIntegrationCreateSapSyncStateInput!) {
    sapIntegrationCreateSapSyncState(payload: $payload) {
      ...SapIntegrationSapSyncStateFields
    }
  }
  ${sapIntegrationSapSyncStateFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  SapIntegrationUpdateSapSyncStateByIdMutation,
  SapIntegrationUpdateSapSyncStateByIdMutationVariables
> = gql`
  mutation SapIntegrationUpdateSapSyncStateById(
    $payload: SapIntegrationUpdateSapSyncStateByIdInput!
    $constraint: QueryStatementInput
  ) {
    sapIntegrationUpdateSapSyncStateById(payload: $payload, constraint: $constraint) {
      ...SapIntegrationSapSyncStateFields
    }
  }
  ${sapIntegrationSapSyncStateFields}
`;

export const updateMutation: TypedDocumentNode<
  SapIntegrationUpdateSapSyncStatesMutation,
  SapIntegrationUpdateSapSyncStatesMutationVariables
> = gql`
  mutation SapIntegrationUpdateSapSyncStates(
    $payload: SapIntegrationUpdateSapSyncStatesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    sapIntegrationUpdateSapSyncStates(payload: $payload, query: $query, constraint: $constraint) {
      ...SapIntegrationSapSyncStateFields
    }
  }
  ${sapIntegrationSapSyncStateFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  SapIntegrationDeleteSapSyncStateByIdMutation,
  SapIntegrationDeleteSapSyncStateByIdMutationVariables
> = gql`
  mutation SapIntegrationDeleteSapSyncStateById($id: ID!, $constraint: QueryStatementInput) {
    sapIntegrationDeleteSapSyncStateById(id: $id, constraint: $constraint) {
      ...SapIntegrationSapSyncStateFields
    }
  }
  ${sapIntegrationSapSyncStateFields}
`;

export const deleteMutation: TypedDocumentNode<
  SapIntegrationDeleteSapSyncStatesMutation,
  SapIntegrationDeleteSapSyncStatesMutationVariables
> = gql`
  mutation SapIntegrationDeleteSapSyncStates(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    sapIntegrationDeleteSapSyncStates(query: $query, constraint: $constraint) {
      ...SapIntegrationSapSyncStateFields
    }
  }
  ${sapIntegrationSapSyncStateFields}
`;
