/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type SapIntegrationCreateSapPullSourceMutation,
  type SapIntegrationCreateSapPullSourceMutationVariables,
  type SapIntegrationDeleteSapPullSourceByIdMutation,
  type SapIntegrationDeleteSapPullSourceByIdMutationVariables,
  type SapIntegrationDeleteSapPullSourcesMutation,
  type SapIntegrationDeleteSapPullSourcesMutationVariables,
  type SapIntegrationFindSapPullSourceByIdQuery,
  type SapIntegrationFindSapPullSourceByIdQueryVariables,
  type SapIntegrationFindSapPullSourceQuery,
  type SapIntegrationFindSapPullSourceQueryVariables,
  type SapIntegrationGetSapPullSourcesQuery,
  type SapIntegrationGetSapPullSourcesQueryVariables,
  type SapIntegrationPaginateSapPullSourcesQuery,
  type SapIntegrationPaginateSapPullSourcesQueryVariables,
  type SapIntegrationSapPullSourceFieldsFragment,
  type SapIntegrationUpdateSapPullSourceByIdMutation,
  type SapIntegrationUpdateSapPullSourceByIdMutationVariables,
  type SapIntegrationUpdateSapPullSourcesMutation,
  type SapIntegrationUpdateSapPullSourcesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const sapIntegrationSapPullSourceFields: TypedDocumentNode<
  SapIntegrationSapPullSourceFieldsFragment,
  unknown
> = gql`
  fragment SapIntegrationSapPullSourceFields on SapIntegrationSapPullSource {
    rowId
    businessObjectCode
    service
    entitySet
    keyField
    expand
    select
    creationDateField
    creationTimeField
    changeDateField
    changeTimeField
    pageSize
    intervalMinutes
    overlapSeconds
    maxAttempts
    retentionDays
    isActive
    watermarkDate
    watermarkTime
    creationWatermarkDate
    creationWatermarkTime
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  SapIntegrationPaginateSapPullSourcesQuery,
  SapIntegrationPaginateSapPullSourcesQueryVariables
> = gql`
  query SapIntegrationPaginateSapPullSources(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: sapIntegrationPaginateSapPullSources(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  SapIntegrationGetSapPullSourcesQuery,
  SapIntegrationGetSapPullSourcesQueryVariables
> = gql`
  query SapIntegrationGetSapPullSources(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: sapIntegrationGetSapPullSources(query: $query, constraint: $constraint) {
      id
      ...SapIntegrationSapPullSourceFields
    }
  }
  ${sapIntegrationSapPullSourceFields}
`;

export const findByIdQuery: TypedDocumentNode<
  SapIntegrationFindSapPullSourceByIdQuery,
  SapIntegrationFindSapPullSourceByIdQueryVariables
> = gql`
  query SapIntegrationFindSapPullSourceById($id: ID, $constraint: QueryStatementInput) {
    object: sapIntegrationFindSapPullSourceById(id: $id, constraint: $constraint) {
      id
      ...SapIntegrationSapPullSourceFields
    }
  }
  ${sapIntegrationSapPullSourceFields}
`;

export const findQuery: TypedDocumentNode<
  SapIntegrationFindSapPullSourceQuery,
  SapIntegrationFindSapPullSourceQueryVariables
> = gql`
  query SapIntegrationFindSapPullSource(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: sapIntegrationFindSapPullSource(query: $query, constraint: $constraint) {
      id
      ...SapIntegrationSapPullSourceFields
    }
  }
  ${sapIntegrationSapPullSourceFields}
`;

export const createMutation: TypedDocumentNode<
  SapIntegrationCreateSapPullSourceMutation,
  SapIntegrationCreateSapPullSourceMutationVariables
> = gql`
  mutation SapIntegrationCreateSapPullSource($payload: SapIntegrationCreateSapPullSourceInput!) {
    sapIntegrationCreateSapPullSource(payload: $payload) {
      ...SapIntegrationSapPullSourceFields
    }
  }
  ${sapIntegrationSapPullSourceFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  SapIntegrationUpdateSapPullSourceByIdMutation,
  SapIntegrationUpdateSapPullSourceByIdMutationVariables
> = gql`
  mutation SapIntegrationUpdateSapPullSourceById(
    $payload: SapIntegrationUpdateSapPullSourceByIdInput!
    $constraint: QueryStatementInput
  ) {
    sapIntegrationUpdateSapPullSourceById(payload: $payload, constraint: $constraint) {
      ...SapIntegrationSapPullSourceFields
    }
  }
  ${sapIntegrationSapPullSourceFields}
`;

export const updateMutation: TypedDocumentNode<
  SapIntegrationUpdateSapPullSourcesMutation,
  SapIntegrationUpdateSapPullSourcesMutationVariables
> = gql`
  mutation SapIntegrationUpdateSapPullSources(
    $payload: SapIntegrationUpdateSapPullSourcesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    sapIntegrationUpdateSapPullSources(payload: $payload, query: $query, constraint: $constraint) {
      ...SapIntegrationSapPullSourceFields
    }
  }
  ${sapIntegrationSapPullSourceFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  SapIntegrationDeleteSapPullSourceByIdMutation,
  SapIntegrationDeleteSapPullSourceByIdMutationVariables
> = gql`
  mutation SapIntegrationDeleteSapPullSourceById($id: ID!, $constraint: QueryStatementInput) {
    sapIntegrationDeleteSapPullSourceById(id: $id, constraint: $constraint) {
      ...SapIntegrationSapPullSourceFields
    }
  }
  ${sapIntegrationSapPullSourceFields}
`;

export const deleteMutation: TypedDocumentNode<
  SapIntegrationDeleteSapPullSourcesMutation,
  SapIntegrationDeleteSapPullSourcesMutationVariables
> = gql`
  mutation SapIntegrationDeleteSapPullSources(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    sapIntegrationDeleteSapPullSources(query: $query, constraint: $constraint) {
      ...SapIntegrationSapPullSourceFields
    }
  }
  ${sapIntegrationSapPullSourceFields}
`;
