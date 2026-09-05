/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerBillingRunFieldsFragment,
  type BillerCancelBillingRunBillingRunMutation,
  type BillerCancelBillingRunBillingRunMutationVariables,
  type BillerCreateBillingRunMutation,
  type BillerCreateBillingRunMutationVariables,
  type BillerCreateBillingRunsMutation,
  type BillerCreateBillingRunsMutationVariables,
  type BillerDeleteBillingRunByIdMutation,
  type BillerDeleteBillingRunByIdMutationVariables,
  type BillerDeleteBillingRunsMutation,
  type BillerDeleteBillingRunsMutationVariables,
  type BillerFindBillingRunByIdQuery,
  type BillerFindBillingRunByIdQueryVariables,
  type BillerFindBillingRunQuery,
  type BillerFindBillingRunQueryVariables,
  type BillerGetBillingRunsQuery,
  type BillerGetBillingRunsQueryVariables,
  type BillerLaunchBillingRunBillingRunMutation,
  type BillerLaunchBillingRunBillingRunMutationVariables,
  type BillerPaginateBillingRunsQuery,
  type BillerPaginateBillingRunsQueryVariables,
  type BillerRetryBillingRunCustomerBillingRunMutation,
  type BillerRetryBillingRunCustomerBillingRunMutationVariables,
  type BillerUpdateBillingRunByIdMutation,
  type BillerUpdateBillingRunByIdMutationVariables,
  type BillerUpdateBillingRunsMutation,
  type BillerUpdateBillingRunsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerBillingRunFields: TypedDocumentNode<BillerBillingRunFieldsFragment, unknown> =
  gql`
    fragment BillerBillingRunFields on BillerBillingRun {
      rowId
      period
      cycle
      state
      launchedByAccountId
      launchedByAccount {
        id
        rowId
        type
        code
        email
        username
        isActive
        tags
        scopes
        dApplicationCodes
        dPermissions
        dTenants
        meta
      }
      customersTotal
      customersOk
      customersFailed
      invoicesCreated
      parameters
      failureReason
      startedAt
      finishedAt
      cancelledAt
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateBillingRunsQuery,
  BillerPaginateBillingRunsQueryVariables
> = gql`
  query BillerPaginateBillingRuns($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginateBillingRuns(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BillerGetBillingRunsQuery,
  BillerGetBillingRunsQueryVariables
> = gql`
  query BillerGetBillingRuns($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: billerGetBillingRuns(query: $query, constraint: $constraint) {
      id
      ...BillerBillingRunFields
    }
  }
  ${billerBillingRunFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BillerFindBillingRunByIdQuery,
  BillerFindBillingRunByIdQueryVariables
> = gql`
  query BillerFindBillingRunById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindBillingRunById(id: $id, constraint: $constraint) {
      id
      ...BillerBillingRunFields
    }
  }
  ${billerBillingRunFields}
`;

export const findQuery: TypedDocumentNode<
  BillerFindBillingRunQuery,
  BillerFindBillingRunQueryVariables
> = gql`
  query BillerFindBillingRun($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: billerFindBillingRun(query: $query, constraint: $constraint) {
      id
      ...BillerBillingRunFields
    }
  }
  ${billerBillingRunFields}
`;

export const createMutation: TypedDocumentNode<
  BillerCreateBillingRunMutation,
  BillerCreateBillingRunMutationVariables
> = gql`
  mutation BillerCreateBillingRun($payload: BillerCreateBillingRunInput!) {
    billerCreateBillingRun(payload: $payload) {
      ...BillerBillingRunFields
    }
  }
  ${billerBillingRunFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateBillingRunsMutation,
  BillerCreateBillingRunsMutationVariables
> = gql`
  mutation BillerCreateBillingRuns($payload: [BillerCreateBillingRunInput]!) {
    billerCreateBillingRuns(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateBillingRunByIdMutation,
  BillerUpdateBillingRunByIdMutationVariables
> = gql`
  mutation BillerUpdateBillingRunById(
    $payload: BillerUpdateBillingRunByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateBillingRunById(payload: $payload, constraint: $constraint) {
      ...BillerBillingRunFields
    }
  }
  ${billerBillingRunFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateBillingRunsMutation,
  BillerUpdateBillingRunsMutationVariables
> = gql`
  mutation BillerUpdateBillingRuns(
    $payload: BillerUpdateBillingRunsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateBillingRuns(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerBillingRunFields
    }
  }
  ${billerBillingRunFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteBillingRunByIdMutation,
  BillerDeleteBillingRunByIdMutationVariables
> = gql`
  mutation BillerDeleteBillingRunById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteBillingRunById(id: $id, constraint: $constraint) {
      ...BillerBillingRunFields
    }
  }
  ${billerBillingRunFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteBillingRunsMutation,
  BillerDeleteBillingRunsMutationVariables
> = gql`
  mutation BillerDeleteBillingRuns($query: QueryStatementInput, $constraint: QueryStatementInput) {
    billerDeleteBillingRuns(query: $query, constraint: $constraint) {
      ...BillerBillingRunFields
    }
  }
  ${billerBillingRunFields}
`;
// Mutation additionalApis
export const launchBillingRunBillingRunMutation: TypedDocumentNode<
  BillerLaunchBillingRunBillingRunMutation,
  BillerLaunchBillingRunBillingRunMutationVariables
> = gql`
  mutation BillerLaunchBillingRunBillingRun(
    $payload: BillerUpdateBillingRunByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerLaunchBillingRunBillingRun(payload: $payload, constraint: $constraint)
  }
`;
export const retryBillingRunCustomerBillingRunMutation: TypedDocumentNode<
  BillerRetryBillingRunCustomerBillingRunMutation,
  BillerRetryBillingRunCustomerBillingRunMutationVariables
> = gql`
  mutation BillerRetryBillingRunCustomerBillingRun(
    $payload: BillerUpdateBillingRunByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerRetryBillingRunCustomerBillingRun(payload: $payload, constraint: $constraint)
  }
`;
export const cancelBillingRunBillingRunMutation: TypedDocumentNode<
  BillerCancelBillingRunBillingRunMutation,
  BillerCancelBillingRunBillingRunMutationVariables
> = gql`
  mutation BillerCancelBillingRunBillingRun(
    $payload: BillerUpdateBillingRunByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerCancelBillingRunBillingRun(payload: $payload, constraint: $constraint)
  }
`;
