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
      billingCycleId
      billingCycle {
        id
        rowId
        code
        name
        isActive
      }
      reservedPeriod
      state
      launchedByAccountId
      # Minimal selection: since T-4.2 the backend serves this cross-BC relation (see
      # crossBcRelations in aurora-drizzle-schema.ts). This field comes back populated only on a
      # read whose query/constraint carries relations: { launchedByAccount: true } — today, only
      # the list's pagination (billing-run.resolvers.ts); the detail read and findRun() (used by
      # the polling composable) do not ask for it and receive null, which nothing renders outside
      # the list column. Never select dPermissions/dTenants/dApplicationCodes/meta/tags/scopes here
      # — a billing list has no business reading the launcher's permission snapshot.
      launchedByAccount {
        id
        email
        username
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
// NOTE: these three operations do NOT follow the CLI's generic additionalApis default shape
// (payload/constraint). Their resolvers were hand-refined (design D13, additional-apis-workflow.md
// Phase 1) to take scalar arguments matching the SDL in
// backend/src/@api/biller/billing-run/graphql/biller-billing-run.graphql — keep this document in
// sync with that file, not with the other mutations below.
export const launchBillingRunBillingRunMutation: TypedDocumentNode<
  BillerLaunchBillingRunBillingRunMutation,
  BillerLaunchBillingRunBillingRunMutationVariables
> = gql`
  mutation BillerLaunchBillingRunBillingRun($period: String!, $cycle: String!) {
    billerLaunchBillingRunBillingRun(period: $period, cycle: $cycle) {
      ...BillerBillingRunFields
    }
  }
  ${billerBillingRunFields}
`;
export const retryBillingRunCustomerBillingRunMutation: TypedDocumentNode<
  BillerRetryBillingRunCustomerBillingRunMutation,
  BillerRetryBillingRunCustomerBillingRunMutationVariables
> = gql`
  mutation BillerRetryBillingRunCustomerBillingRun($runId: ID!, $customerId: ID!) {
    billerRetryBillingRunCustomerBillingRun(runId: $runId, customerId: $customerId)
  }
`;
export const cancelBillingRunBillingRunMutation: TypedDocumentNode<
  BillerCancelBillingRunBillingRunMutation,
  BillerCancelBillingRunBillingRunMutationVariables
> = gql`
  mutation BillerCancelBillingRunBillingRun($runId: ID!) {
    billerCancelBillingRunBillingRun(runId: $runId)
  }
`;
