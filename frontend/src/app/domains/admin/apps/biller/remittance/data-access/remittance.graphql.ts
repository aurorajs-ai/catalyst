/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerCreateRemittanceMutation,
  type BillerCreateRemittanceMutationVariables,
  type BillerCreateRemittancesMutation,
  type BillerCreateRemittancesMutationVariables,
  type BillerDeleteRemittanceByIdMutation,
  type BillerDeleteRemittanceByIdMutationVariables,
  type BillerDeleteRemittancesMutation,
  type BillerDeleteRemittancesMutationVariables,
  type BillerFindRemittanceByIdQuery,
  type BillerFindRemittanceByIdQueryVariables,
  type BillerFindRemittanceQuery,
  type BillerFindRemittanceQueryVariables,
  type BillerGetRemittancesQuery,
  type BillerGetRemittancesQueryVariables,
  type BillerPaginateRemittancesQuery,
  type BillerPaginateRemittancesQueryVariables,
  type BillerRemittanceFieldsFragment,
  type BillerUpdateRemittanceByIdMutation,
  type BillerUpdateRemittanceByIdMutationVariables,
  type BillerUpdateRemittancesMutation,
  type BillerUpdateRemittancesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerRemittanceFields: TypedDocumentNode<BillerRemittanceFieldsFragment, unknown> =
  gql`
    fragment BillerRemittanceFields on BillerRemittance {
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
      period
      status
      isPartial
      invoiceCount
      totalAmount
      generatedAt
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateRemittancesQuery,
  BillerPaginateRemittancesQueryVariables
> = gql`
  query BillerPaginateRemittances($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginateRemittances(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BillerGetRemittancesQuery,
  BillerGetRemittancesQueryVariables
> = gql`
  query BillerGetRemittances($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: billerGetRemittances(query: $query, constraint: $constraint) {
      id
      ...BillerRemittanceFields
    }
  }
  ${billerRemittanceFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BillerFindRemittanceByIdQuery,
  BillerFindRemittanceByIdQueryVariables
> = gql`
  query BillerFindRemittanceById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindRemittanceById(id: $id, constraint: $constraint) {
      id
      ...BillerRemittanceFields
    }
  }
  ${billerRemittanceFields}
`;

export const findQuery: TypedDocumentNode<
  BillerFindRemittanceQuery,
  BillerFindRemittanceQueryVariables
> = gql`
  query BillerFindRemittance($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: billerFindRemittance(query: $query, constraint: $constraint) {
      id
      ...BillerRemittanceFields
    }
  }
  ${billerRemittanceFields}
`;

export const createMutation: TypedDocumentNode<
  BillerCreateRemittanceMutation,
  BillerCreateRemittanceMutationVariables
> = gql`
  mutation BillerCreateRemittance($payload: BillerCreateRemittanceInput!) {
    billerCreateRemittance(payload: $payload) {
      ...BillerRemittanceFields
    }
  }
  ${billerRemittanceFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateRemittancesMutation,
  BillerCreateRemittancesMutationVariables
> = gql`
  mutation BillerCreateRemittances($payload: [BillerCreateRemittanceInput]!) {
    billerCreateRemittances(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateRemittanceByIdMutation,
  BillerUpdateRemittanceByIdMutationVariables
> = gql`
  mutation BillerUpdateRemittanceById(
    $payload: BillerUpdateRemittanceByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateRemittanceById(payload: $payload, constraint: $constraint) {
      ...BillerRemittanceFields
    }
  }
  ${billerRemittanceFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateRemittancesMutation,
  BillerUpdateRemittancesMutationVariables
> = gql`
  mutation BillerUpdateRemittances(
    $payload: BillerUpdateRemittancesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateRemittances(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerRemittanceFields
    }
  }
  ${billerRemittanceFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteRemittanceByIdMutation,
  BillerDeleteRemittanceByIdMutationVariables
> = gql`
  mutation BillerDeleteRemittanceById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteRemittanceById(id: $id, constraint: $constraint) {
      ...BillerRemittanceFields
    }
  }
  ${billerRemittanceFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteRemittancesMutation,
  BillerDeleteRemittancesMutationVariables
> = gql`
  mutation BillerDeleteRemittances($query: QueryStatementInput, $constraint: QueryStatementInput) {
    billerDeleteRemittances(query: $query, constraint: $constraint) {
      ...BillerRemittanceFields
    }
  }
  ${billerRemittanceFields}
`;
