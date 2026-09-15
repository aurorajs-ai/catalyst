/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerBillingCycleFieldsFragment,
  type BillerCreateBillingCycleMutation,
  type BillerCreateBillingCycleMutationVariables,
  type BillerCreateBillingCyclesMutation,
  type BillerCreateBillingCyclesMutationVariables,
  type BillerDeleteBillingCycleByIdMutation,
  type BillerDeleteBillingCycleByIdMutationVariables,
  type BillerDeleteBillingCyclesMutation,
  type BillerDeleteBillingCyclesMutationVariables,
  type BillerFindBillingCycleByIdQuery,
  type BillerFindBillingCycleByIdQueryVariables,
  type BillerFindBillingCycleQuery,
  type BillerFindBillingCycleQueryVariables,
  type BillerGetBillingCyclesQuery,
  type BillerGetBillingCyclesQueryVariables,
  type BillerPaginateBillingCyclesQuery,
  type BillerPaginateBillingCyclesQueryVariables,
  type BillerUpdateBillingCycleByIdMutation,
  type BillerUpdateBillingCycleByIdMutationVariables,
  type BillerUpdateBillingCyclesMutation,
  type BillerUpdateBillingCyclesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerBillingCycleFields: TypedDocumentNode<
  BillerBillingCycleFieldsFragment,
  unknown
> = gql`
  fragment BillerBillingCycleFields on BillerBillingCycle {
    rowId
    code
    name
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateBillingCyclesQuery,
  BillerPaginateBillingCyclesQueryVariables
> = gql`
  query BillerPaginateBillingCycles($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginateBillingCycles(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BillerGetBillingCyclesQuery,
  BillerGetBillingCyclesQueryVariables
> = gql`
  query BillerGetBillingCycles($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: billerGetBillingCycles(query: $query, constraint: $constraint) {
      id
      ...BillerBillingCycleFields
    }
  }
  ${billerBillingCycleFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BillerFindBillingCycleByIdQuery,
  BillerFindBillingCycleByIdQueryVariables
> = gql`
  query BillerFindBillingCycleById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindBillingCycleById(id: $id, constraint: $constraint) {
      id
      ...BillerBillingCycleFields
    }
  }
  ${billerBillingCycleFields}
`;

export const findQuery: TypedDocumentNode<
  BillerFindBillingCycleQuery,
  BillerFindBillingCycleQueryVariables
> = gql`
  query BillerFindBillingCycle($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: billerFindBillingCycle(query: $query, constraint: $constraint) {
      id
      ...BillerBillingCycleFields
    }
  }
  ${billerBillingCycleFields}
`;

export const createMutation: TypedDocumentNode<
  BillerCreateBillingCycleMutation,
  BillerCreateBillingCycleMutationVariables
> = gql`
  mutation BillerCreateBillingCycle($payload: BillerCreateBillingCycleInput!) {
    billerCreateBillingCycle(payload: $payload) {
      ...BillerBillingCycleFields
    }
  }
  ${billerBillingCycleFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateBillingCyclesMutation,
  BillerCreateBillingCyclesMutationVariables
> = gql`
  mutation BillerCreateBillingCycles($payload: [BillerCreateBillingCycleInput]!) {
    billerCreateBillingCycles(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateBillingCycleByIdMutation,
  BillerUpdateBillingCycleByIdMutationVariables
> = gql`
  mutation BillerUpdateBillingCycleById(
    $payload: BillerUpdateBillingCycleByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateBillingCycleById(payload: $payload, constraint: $constraint) {
      ...BillerBillingCycleFields
    }
  }
  ${billerBillingCycleFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateBillingCyclesMutation,
  BillerUpdateBillingCyclesMutationVariables
> = gql`
  mutation BillerUpdateBillingCycles(
    $payload: BillerUpdateBillingCyclesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateBillingCycles(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerBillingCycleFields
    }
  }
  ${billerBillingCycleFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteBillingCycleByIdMutation,
  BillerDeleteBillingCycleByIdMutationVariables
> = gql`
  mutation BillerDeleteBillingCycleById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteBillingCycleById(id: $id, constraint: $constraint) {
      ...BillerBillingCycleFields
    }
  }
  ${billerBillingCycleFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteBillingCyclesMutation,
  BillerDeleteBillingCyclesMutationVariables
> = gql`
  mutation BillerDeleteBillingCycles(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerDeleteBillingCycles(query: $query, constraint: $constraint) {
      ...BillerBillingCycleFields
    }
  }
  ${billerBillingCycleFields}
`;
