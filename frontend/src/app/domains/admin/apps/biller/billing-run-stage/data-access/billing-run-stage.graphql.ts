/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerBillingRunStageFieldsFragment,
  type BillerCreateBillingRunStageMutation,
  type BillerCreateBillingRunStageMutationVariables,
  type BillerCreateBillingRunStagesMutation,
  type BillerCreateBillingRunStagesMutationVariables,
  type BillerDeleteBillingRunStageByIdMutation,
  type BillerDeleteBillingRunStageByIdMutationVariables,
  type BillerDeleteBillingRunStagesMutation,
  type BillerDeleteBillingRunStagesMutationVariables,
  type BillerFindBillingRunStageByIdQuery,
  type BillerFindBillingRunStageByIdQueryVariables,
  type BillerFindBillingRunStageQuery,
  type BillerFindBillingRunStageQueryVariables,
  type BillerGetBillingRunStagesQuery,
  type BillerGetBillingRunStagesQueryVariables,
  type BillerPaginateBillingRunStagesQuery,
  type BillerPaginateBillingRunStagesQueryVariables,
  type BillerUpdateBillingRunStageByIdMutation,
  type BillerUpdateBillingRunStageByIdMutationVariables,
  type BillerUpdateBillingRunStagesMutation,
  type BillerUpdateBillingRunStagesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerBillingRunStageFields: TypedDocumentNode<
  BillerBillingRunStageFieldsFragment,
  unknown
> = gql`
  fragment BillerBillingRunStageFields on BillerBillingRunStage {
    rowId
    billingRunId
    billingRun {
      id
      rowId
      period
      billingCycleId
      state
      customersTotal
      customersOk
      customersFailed
      invoicesCreated
      parameters
      failureReason
      startedAt
      finishedAt
      cancelledAt
    }
    stage
    jobsTotal
    jobsCompleted
    jobsFailed
    jobsPending
    startedAt
    finishedAt
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateBillingRunStagesQuery,
  BillerPaginateBillingRunStagesQueryVariables
> = gql`
  query BillerPaginateBillingRunStages(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: billerPaginateBillingRunStages(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BillerGetBillingRunStagesQuery,
  BillerGetBillingRunStagesQueryVariables
> = gql`
  query BillerGetBillingRunStages($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: billerGetBillingRunStages(query: $query, constraint: $constraint) {
      id
      ...BillerBillingRunStageFields
    }
  }
  ${billerBillingRunStageFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BillerFindBillingRunStageByIdQuery,
  BillerFindBillingRunStageByIdQueryVariables
> = gql`
  query BillerFindBillingRunStageById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindBillingRunStageById(id: $id, constraint: $constraint) {
      id
      ...BillerBillingRunStageFields
    }
  }
  ${billerBillingRunStageFields}
`;

export const findQuery: TypedDocumentNode<
  BillerFindBillingRunStageQuery,
  BillerFindBillingRunStageQueryVariables
> = gql`
  query BillerFindBillingRunStage($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: billerFindBillingRunStage(query: $query, constraint: $constraint) {
      id
      ...BillerBillingRunStageFields
    }
  }
  ${billerBillingRunStageFields}
`;

export const createMutation: TypedDocumentNode<
  BillerCreateBillingRunStageMutation,
  BillerCreateBillingRunStageMutationVariables
> = gql`
  mutation BillerCreateBillingRunStage($payload: BillerCreateBillingRunStageInput!) {
    billerCreateBillingRunStage(payload: $payload) {
      ...BillerBillingRunStageFields
    }
  }
  ${billerBillingRunStageFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateBillingRunStagesMutation,
  BillerCreateBillingRunStagesMutationVariables
> = gql`
  mutation BillerCreateBillingRunStages($payload: [BillerCreateBillingRunStageInput]!) {
    billerCreateBillingRunStages(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateBillingRunStageByIdMutation,
  BillerUpdateBillingRunStageByIdMutationVariables
> = gql`
  mutation BillerUpdateBillingRunStageById(
    $payload: BillerUpdateBillingRunStageByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateBillingRunStageById(payload: $payload, constraint: $constraint) {
      ...BillerBillingRunStageFields
    }
  }
  ${billerBillingRunStageFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateBillingRunStagesMutation,
  BillerUpdateBillingRunStagesMutationVariables
> = gql`
  mutation BillerUpdateBillingRunStages(
    $payload: BillerUpdateBillingRunStagesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateBillingRunStages(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerBillingRunStageFields
    }
  }
  ${billerBillingRunStageFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteBillingRunStageByIdMutation,
  BillerDeleteBillingRunStageByIdMutationVariables
> = gql`
  mutation BillerDeleteBillingRunStageById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteBillingRunStageById(id: $id, constraint: $constraint) {
      ...BillerBillingRunStageFields
    }
  }
  ${billerBillingRunStageFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteBillingRunStagesMutation,
  BillerDeleteBillingRunStagesMutationVariables
> = gql`
  mutation BillerDeleteBillingRunStages(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerDeleteBillingRunStages(query: $query, constraint: $constraint) {
      ...BillerBillingRunStageFields
    }
  }
  ${billerBillingRunStageFields}
`;
