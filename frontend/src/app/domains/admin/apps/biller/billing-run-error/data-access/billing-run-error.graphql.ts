/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerBillingRunErrorFieldsFragment,
  type BillerCreateBillingRunErrorMutation,
  type BillerCreateBillingRunErrorMutationVariables,
  type BillerCreateBillingRunErrorsMutation,
  type BillerCreateBillingRunErrorsMutationVariables,
  type BillerDeleteBillingRunErrorByIdMutation,
  type BillerDeleteBillingRunErrorByIdMutationVariables,
  type BillerDeleteBillingRunErrorsMutation,
  type BillerDeleteBillingRunErrorsMutationVariables,
  type BillerFindBillingRunErrorByIdQuery,
  type BillerFindBillingRunErrorByIdQueryVariables,
  type BillerFindBillingRunErrorQuery,
  type BillerFindBillingRunErrorQueryVariables,
  type BillerGetBillingRunErrorsQuery,
  type BillerGetBillingRunErrorsQueryVariables,
  type BillerPaginateBillingRunErrorsQuery,
  type BillerPaginateBillingRunErrorsQueryVariables,
  type BillerUpdateBillingRunErrorByIdMutation,
  type BillerUpdateBillingRunErrorByIdMutationVariables,
  type BillerUpdateBillingRunErrorsMutation,
  type BillerUpdateBillingRunErrorsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerBillingRunErrorFields: TypedDocumentNode<
  BillerBillingRunErrorFieldsFragment,
  unknown
> = gql`
  fragment BillerBillingRunErrorFields on BillerBillingRunError {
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
    customerId
    customer {
      id
      rowId
      code
      name
      surname
      taxId
      address
      postalCode
      city
      country
      iban
      billingCycleId
      status
      registeredAt
      deregisteredAt
      email
      isBillingFailureSimulated
    }
    jobId
    attempts
    error
    recordedAt
    retriedAt
    isResolved
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateBillingRunErrorsQuery,
  BillerPaginateBillingRunErrorsQueryVariables
> = gql`
  query BillerPaginateBillingRunErrors(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: billerPaginateBillingRunErrors(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BillerGetBillingRunErrorsQuery,
  BillerGetBillingRunErrorsQueryVariables
> = gql`
  query BillerGetBillingRunErrors($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: billerGetBillingRunErrors(query: $query, constraint: $constraint) {
      id
      ...BillerBillingRunErrorFields
    }
  }
  ${billerBillingRunErrorFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BillerFindBillingRunErrorByIdQuery,
  BillerFindBillingRunErrorByIdQueryVariables
> = gql`
  query BillerFindBillingRunErrorById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindBillingRunErrorById(id: $id, constraint: $constraint) {
      id
      ...BillerBillingRunErrorFields
    }
  }
  ${billerBillingRunErrorFields}
`;

export const findQuery: TypedDocumentNode<
  BillerFindBillingRunErrorQuery,
  BillerFindBillingRunErrorQueryVariables
> = gql`
  query BillerFindBillingRunError($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: billerFindBillingRunError(query: $query, constraint: $constraint) {
      id
      ...BillerBillingRunErrorFields
    }
  }
  ${billerBillingRunErrorFields}
`;

export const createMutation: TypedDocumentNode<
  BillerCreateBillingRunErrorMutation,
  BillerCreateBillingRunErrorMutationVariables
> = gql`
  mutation BillerCreateBillingRunError($payload: BillerCreateBillingRunErrorInput!) {
    billerCreateBillingRunError(payload: $payload) {
      ...BillerBillingRunErrorFields
    }
  }
  ${billerBillingRunErrorFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateBillingRunErrorsMutation,
  BillerCreateBillingRunErrorsMutationVariables
> = gql`
  mutation BillerCreateBillingRunErrors($payload: [BillerCreateBillingRunErrorInput]!) {
    billerCreateBillingRunErrors(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateBillingRunErrorByIdMutation,
  BillerUpdateBillingRunErrorByIdMutationVariables
> = gql`
  mutation BillerUpdateBillingRunErrorById(
    $payload: BillerUpdateBillingRunErrorByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateBillingRunErrorById(payload: $payload, constraint: $constraint) {
      ...BillerBillingRunErrorFields
    }
  }
  ${billerBillingRunErrorFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateBillingRunErrorsMutation,
  BillerUpdateBillingRunErrorsMutationVariables
> = gql`
  mutation BillerUpdateBillingRunErrors(
    $payload: BillerUpdateBillingRunErrorsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateBillingRunErrors(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerBillingRunErrorFields
    }
  }
  ${billerBillingRunErrorFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteBillingRunErrorByIdMutation,
  BillerDeleteBillingRunErrorByIdMutationVariables
> = gql`
  mutation BillerDeleteBillingRunErrorById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteBillingRunErrorById(id: $id, constraint: $constraint) {
      ...BillerBillingRunErrorFields
    }
  }
  ${billerBillingRunErrorFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteBillingRunErrorsMutation,
  BillerDeleteBillingRunErrorsMutationVariables
> = gql`
  mutation BillerDeleteBillingRunErrors(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerDeleteBillingRunErrors(query: $query, constraint: $constraint) {
      ...BillerBillingRunErrorFields
    }
  }
  ${billerBillingRunErrorFields}
`;
