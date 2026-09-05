/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerCreateInvoiceLineMutation,
  type BillerCreateInvoiceLineMutationVariables,
  type BillerCreateInvoiceLinesMutation,
  type BillerCreateInvoiceLinesMutationVariables,
  type BillerDeleteInvoiceLineByIdMutation,
  type BillerDeleteInvoiceLineByIdMutationVariables,
  type BillerDeleteInvoiceLinesMutation,
  type BillerDeleteInvoiceLinesMutationVariables,
  type BillerFindInvoiceLineByIdQuery,
  type BillerFindInvoiceLineByIdQueryVariables,
  type BillerFindInvoiceLineQuery,
  type BillerFindInvoiceLineQueryVariables,
  type BillerGetInvoiceLinesQuery,
  type BillerGetInvoiceLinesQueryVariables,
  type BillerInvoiceLineFieldsFragment,
  type BillerPaginateInvoiceLinesQuery,
  type BillerPaginateInvoiceLinesQueryVariables,
  type BillerUpdateInvoiceLineByIdMutation,
  type BillerUpdateInvoiceLineByIdMutationVariables,
  type BillerUpdateInvoiceLinesMutation,
  type BillerUpdateInvoiceLinesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerInvoiceLineFields: TypedDocumentNode<BillerInvoiceLineFieldsFragment, unknown> =
  gql`
    fragment BillerInvoiceLineFields on BillerInvoiceLine {
      rowId
      invoiceId
      invoice {
        id
        rowId
        period
        periodStart
        periodEnd
        issuedAt
        dueDate
        number
        idempotencyKey
        netTotal
        taxTotal
        grossTotal
        toRefund
      }
      concept
      deviceId
      device {
        id
        rowId
        code
        feeMode
        serialNumber
        licensePlate
        status
        deliveredAt
        deregisteredAt
        payPerUseFrom
        payPerUseTo
      }
      deviceCount
      quantity
      netAmount
      taxRate
      grossAmount
      sourceRef
      sort
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateInvoiceLinesQuery,
  BillerPaginateInvoiceLinesQueryVariables
> = gql`
  query BillerPaginateInvoiceLines($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginateInvoiceLines(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BillerGetInvoiceLinesQuery,
  BillerGetInvoiceLinesQueryVariables
> = gql`
  query BillerGetInvoiceLines($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: billerGetInvoiceLines(query: $query, constraint: $constraint) {
      id
      ...BillerInvoiceLineFields
    }
  }
  ${billerInvoiceLineFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BillerFindInvoiceLineByIdQuery,
  BillerFindInvoiceLineByIdQueryVariables
> = gql`
  query BillerFindInvoiceLineById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindInvoiceLineById(id: $id, constraint: $constraint) {
      id
      ...BillerInvoiceLineFields
    }
  }
  ${billerInvoiceLineFields}
`;

export const findQuery: TypedDocumentNode<
  BillerFindInvoiceLineQuery,
  BillerFindInvoiceLineQueryVariables
> = gql`
  query BillerFindInvoiceLine($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: billerFindInvoiceLine(query: $query, constraint: $constraint) {
      id
      ...BillerInvoiceLineFields
    }
  }
  ${billerInvoiceLineFields}
`;

export const createMutation: TypedDocumentNode<
  BillerCreateInvoiceLineMutation,
  BillerCreateInvoiceLineMutationVariables
> = gql`
  mutation BillerCreateInvoiceLine($payload: BillerCreateInvoiceLineInput!) {
    billerCreateInvoiceLine(payload: $payload) {
      ...BillerInvoiceLineFields
    }
  }
  ${billerInvoiceLineFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateInvoiceLinesMutation,
  BillerCreateInvoiceLinesMutationVariables
> = gql`
  mutation BillerCreateInvoiceLines($payload: [BillerCreateInvoiceLineInput]!) {
    billerCreateInvoiceLines(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateInvoiceLineByIdMutation,
  BillerUpdateInvoiceLineByIdMutationVariables
> = gql`
  mutation BillerUpdateInvoiceLineById(
    $payload: BillerUpdateInvoiceLineByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateInvoiceLineById(payload: $payload, constraint: $constraint) {
      ...BillerInvoiceLineFields
    }
  }
  ${billerInvoiceLineFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateInvoiceLinesMutation,
  BillerUpdateInvoiceLinesMutationVariables
> = gql`
  mutation BillerUpdateInvoiceLines(
    $payload: BillerUpdateInvoiceLinesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateInvoiceLines(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerInvoiceLineFields
    }
  }
  ${billerInvoiceLineFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteInvoiceLineByIdMutation,
  BillerDeleteInvoiceLineByIdMutationVariables
> = gql`
  mutation BillerDeleteInvoiceLineById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteInvoiceLineById(id: $id, constraint: $constraint) {
      ...BillerInvoiceLineFields
    }
  }
  ${billerInvoiceLineFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteInvoiceLinesMutation,
  BillerDeleteInvoiceLinesMutationVariables
> = gql`
  mutation BillerDeleteInvoiceLines($query: QueryStatementInput, $constraint: QueryStatementInput) {
    billerDeleteInvoiceLines(query: $query, constraint: $constraint) {
      ...BillerInvoiceLineFields
    }
  }
  ${billerInvoiceLineFields}
`;
