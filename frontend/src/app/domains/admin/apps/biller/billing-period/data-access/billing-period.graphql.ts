/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerBillingPeriodFieldsFragment,
  type BillerCreateBillingPeriodMutation,
  type BillerCreateBillingPeriodMutationVariables,
  type BillerCreateBillingPeriodsMutation,
  type BillerCreateBillingPeriodsMutationVariables,
  type BillerDeleteBillingPeriodByIdMutation,
  type BillerDeleteBillingPeriodByIdMutationVariables,
  type BillerDeleteBillingPeriodsMutation,
  type BillerDeleteBillingPeriodsMutationVariables,
  type BillerFindBillingPeriodByIdQuery,
  type BillerFindBillingPeriodByIdQueryVariables,
  type BillerFindBillingPeriodQuery,
  type BillerFindBillingPeriodQueryVariables,
  type BillerGetBillingPeriodsQuery,
  type BillerGetBillingPeriodsQueryVariables,
  type BillerPaginateBillingPeriodsQuery,
  type BillerPaginateBillingPeriodsQueryVariables,
  type BillerUpdateBillingPeriodByIdMutation,
  type BillerUpdateBillingPeriodByIdMutationVariables,
  type BillerUpdateBillingPeriodsMutation,
  type BillerUpdateBillingPeriodsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerBillingPeriodFields: TypedDocumentNode<
  BillerBillingPeriodFieldsFragment,
  unknown
> = gql`
  fragment BillerBillingPeriodFields on BillerBillingPeriod {
    rowId
    period
    currentBillingRunId
    currentBillingRun {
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
    billedAt
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateBillingPeriodsQuery,
  BillerPaginateBillingPeriodsQueryVariables
> = gql`
  query BillerPaginateBillingPeriods(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: billerPaginateBillingPeriods(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BillerGetBillingPeriodsQuery,
  BillerGetBillingPeriodsQueryVariables
> = gql`
  query BillerGetBillingPeriods($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: billerGetBillingPeriods(query: $query, constraint: $constraint) {
      id
      ...BillerBillingPeriodFields
    }
  }
  ${billerBillingPeriodFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BillerFindBillingPeriodByIdQuery,
  BillerFindBillingPeriodByIdQueryVariables
> = gql`
  query BillerFindBillingPeriodById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindBillingPeriodById(id: $id, constraint: $constraint) {
      id
      ...BillerBillingPeriodFields
    }
  }
  ${billerBillingPeriodFields}
`;

export const findQuery: TypedDocumentNode<
  BillerFindBillingPeriodQuery,
  BillerFindBillingPeriodQueryVariables
> = gql`
  query BillerFindBillingPeriod($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: billerFindBillingPeriod(query: $query, constraint: $constraint) {
      id
      ...BillerBillingPeriodFields
    }
  }
  ${billerBillingPeriodFields}
`;

export const createMutation: TypedDocumentNode<
  BillerCreateBillingPeriodMutation,
  BillerCreateBillingPeriodMutationVariables
> = gql`
  mutation BillerCreateBillingPeriod($payload: BillerCreateBillingPeriodInput!) {
    billerCreateBillingPeriod(payload: $payload) {
      ...BillerBillingPeriodFields
    }
  }
  ${billerBillingPeriodFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateBillingPeriodsMutation,
  BillerCreateBillingPeriodsMutationVariables
> = gql`
  mutation BillerCreateBillingPeriods($payload: [BillerCreateBillingPeriodInput]!) {
    billerCreateBillingPeriods(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateBillingPeriodByIdMutation,
  BillerUpdateBillingPeriodByIdMutationVariables
> = gql`
  mutation BillerUpdateBillingPeriodById(
    $payload: BillerUpdateBillingPeriodByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateBillingPeriodById(payload: $payload, constraint: $constraint) {
      ...BillerBillingPeriodFields
    }
  }
  ${billerBillingPeriodFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateBillingPeriodsMutation,
  BillerUpdateBillingPeriodsMutationVariables
> = gql`
  mutation BillerUpdateBillingPeriods(
    $payload: BillerUpdateBillingPeriodsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateBillingPeriods(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerBillingPeriodFields
    }
  }
  ${billerBillingPeriodFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteBillingPeriodByIdMutation,
  BillerDeleteBillingPeriodByIdMutationVariables
> = gql`
  mutation BillerDeleteBillingPeriodById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteBillingPeriodById(id: $id, constraint: $constraint) {
      ...BillerBillingPeriodFields
    }
  }
  ${billerBillingPeriodFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteBillingPeriodsMutation,
  BillerDeleteBillingPeriodsMutationVariables
> = gql`
  mutation BillerDeleteBillingPeriods(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerDeleteBillingPeriods(query: $query, constraint: $constraint) {
      ...BillerBillingPeriodFields
    }
  }
  ${billerBillingPeriodFields}
`;
