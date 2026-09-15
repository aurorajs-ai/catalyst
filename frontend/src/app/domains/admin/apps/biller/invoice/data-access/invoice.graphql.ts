/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerCreateInvoiceMutation,
  type BillerCreateInvoiceMutationVariables,
  type BillerCreateInvoicesMutation,
  type BillerCreateInvoicesMutationVariables,
  type BillerDeleteInvoiceByIdMutation,
  type BillerDeleteInvoiceByIdMutationVariables,
  type BillerDeleteInvoicesMutation,
  type BillerDeleteInvoicesMutationVariables,
  type BillerFindInvoiceByIdQuery,
  type BillerFindInvoiceByIdQueryVariables,
  type BillerFindInvoiceQuery,
  type BillerFindInvoiceQueryVariables,
  type BillerGetInvoicesQuery,
  type BillerGetInvoicesQueryVariables,
  type BillerInvoiceFieldsFragment,
  type BillerPaginateInvoicesQuery,
  type BillerPaginateInvoicesQueryVariables,
  type BillerUpdateInvoiceByIdMutation,
  type BillerUpdateInvoiceByIdMutationVariables,
  type BillerUpdateInvoicesMutation,
  type BillerUpdateInvoicesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerInvoiceFields: TypedDocumentNode<BillerInvoiceFieldsFragment, unknown> = gql`
  fragment BillerInvoiceFields on BillerInvoice {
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
    remittanceId
    remittance {
      id
      rowId
      period
      status
      isPartial
      invoiceCount
      totalAmount
      generatedAt
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateInvoicesQuery,
  BillerPaginateInvoicesQueryVariables
> = gql`
  query BillerPaginateInvoices($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginateInvoices(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<BillerGetInvoicesQuery, BillerGetInvoicesQueryVariables> =
  gql`
    query BillerGetInvoices($query: QueryStatementInput, $constraint: QueryStatementInput) {
      objects: billerGetInvoices(query: $query, constraint: $constraint) {
        id
        ...BillerInvoiceFields
      }
    }
    ${billerInvoiceFields}
  `;

export const findByIdQuery: TypedDocumentNode<
  BillerFindInvoiceByIdQuery,
  BillerFindInvoiceByIdQueryVariables
> = gql`
  query BillerFindInvoiceById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindInvoiceById(id: $id, constraint: $constraint) {
      id
      ...BillerInvoiceFields
    }
  }
  ${billerInvoiceFields}
`;

export const findQuery: TypedDocumentNode<BillerFindInvoiceQuery, BillerFindInvoiceQueryVariables> =
  gql`
    query BillerFindInvoice($query: QueryStatementInput, $constraint: QueryStatementInput) {
      object: billerFindInvoice(query: $query, constraint: $constraint) {
        id
        ...BillerInvoiceFields
      }
    }
    ${billerInvoiceFields}
  `;

export const createMutation: TypedDocumentNode<
  BillerCreateInvoiceMutation,
  BillerCreateInvoiceMutationVariables
> = gql`
  mutation BillerCreateInvoice($payload: BillerCreateInvoiceInput!) {
    billerCreateInvoice(payload: $payload) {
      ...BillerInvoiceFields
    }
  }
  ${billerInvoiceFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateInvoicesMutation,
  BillerCreateInvoicesMutationVariables
> = gql`
  mutation BillerCreateInvoices($payload: [BillerCreateInvoiceInput]!) {
    billerCreateInvoices(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateInvoiceByIdMutation,
  BillerUpdateInvoiceByIdMutationVariables
> = gql`
  mutation BillerUpdateInvoiceById(
    $payload: BillerUpdateInvoiceByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateInvoiceById(payload: $payload, constraint: $constraint) {
      ...BillerInvoiceFields
    }
  }
  ${billerInvoiceFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateInvoicesMutation,
  BillerUpdateInvoicesMutationVariables
> = gql`
  mutation BillerUpdateInvoices(
    $payload: BillerUpdateInvoicesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateInvoices(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerInvoiceFields
    }
  }
  ${billerInvoiceFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteInvoiceByIdMutation,
  BillerDeleteInvoiceByIdMutationVariables
> = gql`
  mutation BillerDeleteInvoiceById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteInvoiceById(id: $id, constraint: $constraint) {
      ...BillerInvoiceFields
    }
  }
  ${billerInvoiceFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteInvoicesMutation,
  BillerDeleteInvoicesMutationVariables
> = gql`
  mutation BillerDeleteInvoices($query: QueryStatementInput, $constraint: QueryStatementInput) {
    billerDeleteInvoices(query: $query, constraint: $constraint) {
      ...BillerInvoiceFields
    }
  }
  ${billerInvoiceFields}
`;
