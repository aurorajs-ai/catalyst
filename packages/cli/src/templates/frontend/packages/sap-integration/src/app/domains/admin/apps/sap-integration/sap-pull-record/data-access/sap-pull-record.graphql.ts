/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type SapIntegrationCreateSapPullRecordMutation,
  type SapIntegrationCreateSapPullRecordMutationVariables,
  type SapIntegrationCreateSapPullRecordsMutation,
  type SapIntegrationCreateSapPullRecordsMutationVariables,
  type SapIntegrationDeleteSapPullRecordByIdMutation,
  type SapIntegrationDeleteSapPullRecordByIdMutationVariables,
  type SapIntegrationDeleteSapPullRecordsMutation,
  type SapIntegrationDeleteSapPullRecordsMutationVariables,
  type SapIntegrationFindSapPullRecordByIdQuery,
  type SapIntegrationFindSapPullRecordByIdQueryVariables,
  type SapIntegrationFindSapPullRecordQuery,
  type SapIntegrationFindSapPullRecordQueryVariables,
  type SapIntegrationGetSapPullRecordsQuery,
  type SapIntegrationGetSapPullRecordsQueryVariables,
  type SapIntegrationPaginateSapPullRecordsQuery,
  type SapIntegrationPaginateSapPullRecordsQueryVariables,
  type SapIntegrationSapPullRecordFieldsFragment,
  type SapIntegrationUpdateSapPullRecordByIdMutation,
  type SapIntegrationUpdateSapPullRecordByIdMutationVariables,
  type SapIntegrationUpdateSapPullRecordsMutation,
  type SapIntegrationUpdateSapPullRecordsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const sapIntegrationSapPullRecordFields: TypedDocumentNode<
  SapIntegrationSapPullRecordFieldsFragment,
  unknown
> = gql`
  fragment SapIntegrationSapPullRecordFields on SapIntegrationSapPullRecord {
    rowId
    businessObjectCode
    sapKey
    payload
    status
    attempts
    errorMessage
    processedAt
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  SapIntegrationPaginateSapPullRecordsQuery,
  SapIntegrationPaginateSapPullRecordsQueryVariables
> = gql`
  query SapIntegrationPaginateSapPullRecords(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: sapIntegrationPaginateSapPullRecords(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  SapIntegrationGetSapPullRecordsQuery,
  SapIntegrationGetSapPullRecordsQueryVariables
> = gql`
  query SapIntegrationGetSapPullRecords(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: sapIntegrationGetSapPullRecords(query: $query, constraint: $constraint) {
      id
      ...SapIntegrationSapPullRecordFields
    }
  }
  ${sapIntegrationSapPullRecordFields}
`;

export const findByIdQuery: TypedDocumentNode<
  SapIntegrationFindSapPullRecordByIdQuery,
  SapIntegrationFindSapPullRecordByIdQueryVariables
> = gql`
  query SapIntegrationFindSapPullRecordById($id: ID, $constraint: QueryStatementInput) {
    object: sapIntegrationFindSapPullRecordById(id: $id, constraint: $constraint) {
      id
      ...SapIntegrationSapPullRecordFields
    }
  }
  ${sapIntegrationSapPullRecordFields}
`;

export const findQuery: TypedDocumentNode<
  SapIntegrationFindSapPullRecordQuery,
  SapIntegrationFindSapPullRecordQueryVariables
> = gql`
  query SapIntegrationFindSapPullRecord(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: sapIntegrationFindSapPullRecord(query: $query, constraint: $constraint) {
      id
      ...SapIntegrationSapPullRecordFields
    }
  }
  ${sapIntegrationSapPullRecordFields}
`;

export const createMutation: TypedDocumentNode<
  SapIntegrationCreateSapPullRecordMutation,
  SapIntegrationCreateSapPullRecordMutationVariables
> = gql`
  mutation SapIntegrationCreateSapPullRecord($payload: SapIntegrationCreateSapPullRecordInput!) {
    sapIntegrationCreateSapPullRecord(payload: $payload) {
      ...SapIntegrationSapPullRecordFields
    }
  }
  ${sapIntegrationSapPullRecordFields}
`;

export const insertMutation: TypedDocumentNode<
  SapIntegrationCreateSapPullRecordsMutation,
  SapIntegrationCreateSapPullRecordsMutationVariables
> = gql`
  mutation SapIntegrationCreateSapPullRecords($payload: [SapIntegrationCreateSapPullRecordInput]!) {
    sapIntegrationCreateSapPullRecords(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  SapIntegrationUpdateSapPullRecordByIdMutation,
  SapIntegrationUpdateSapPullRecordByIdMutationVariables
> = gql`
  mutation SapIntegrationUpdateSapPullRecordById(
    $payload: SapIntegrationUpdateSapPullRecordByIdInput!
    $constraint: QueryStatementInput
  ) {
    sapIntegrationUpdateSapPullRecordById(payload: $payload, constraint: $constraint) {
      ...SapIntegrationSapPullRecordFields
    }
  }
  ${sapIntegrationSapPullRecordFields}
`;

export const updateMutation: TypedDocumentNode<
  SapIntegrationUpdateSapPullRecordsMutation,
  SapIntegrationUpdateSapPullRecordsMutationVariables
> = gql`
  mutation SapIntegrationUpdateSapPullRecords(
    $payload: SapIntegrationUpdateSapPullRecordsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    sapIntegrationUpdateSapPullRecords(payload: $payload, query: $query, constraint: $constraint) {
      ...SapIntegrationSapPullRecordFields
    }
  }
  ${sapIntegrationSapPullRecordFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  SapIntegrationDeleteSapPullRecordByIdMutation,
  SapIntegrationDeleteSapPullRecordByIdMutationVariables
> = gql`
  mutation SapIntegrationDeleteSapPullRecordById($id: ID!, $constraint: QueryStatementInput) {
    sapIntegrationDeleteSapPullRecordById(id: $id, constraint: $constraint) {
      ...SapIntegrationSapPullRecordFields
    }
  }
  ${sapIntegrationSapPullRecordFields}
`;

export const deleteMutation: TypedDocumentNode<
  SapIntegrationDeleteSapPullRecordsMutation,
  SapIntegrationDeleteSapPullRecordsMutationVariables
> = gql`
  mutation SapIntegrationDeleteSapPullRecords(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    sapIntegrationDeleteSapPullRecords(query: $query, constraint: $constraint) {
      ...SapIntegrationSapPullRecordFields
    }
  }
  ${sapIntegrationSapPullRecordFields}
`;
