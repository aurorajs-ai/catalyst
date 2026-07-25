/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateSalesInvoicePositionMutation,
  type BusinessPartnerPortalCreateSalesInvoicePositionMutationVariables,
  type BusinessPartnerPortalDeleteSalesInvoicePositionByIdMutation,
  type BusinessPartnerPortalDeleteSalesInvoicePositionByIdMutationVariables,
  type BusinessPartnerPortalFindSalesInvoicePositionByIdQuery,
  type BusinessPartnerPortalFindSalesInvoicePositionByIdQueryVariables,
  type BusinessPartnerPortalFindSalesInvoicePositionQuery,
  type BusinessPartnerPortalFindSalesInvoicePositionQueryVariables,
  type BusinessPartnerPortalGetSalesInvoicePositionsQuery,
  type BusinessPartnerPortalGetSalesInvoicePositionsQueryVariables,
  type BusinessPartnerPortalPaginateSalesInvoicePositionsQuery,
  type BusinessPartnerPortalPaginateSalesInvoicePositionsQueryVariables,
  type BusinessPartnerPortalSalesInvoicePositionFieldsFragment,
  type BusinessPartnerPortalUpdateSalesInvoicePositionByIdMutation,
  type BusinessPartnerPortalUpdateSalesInvoicePositionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalSalesInvoicePositionFields: TypedDocumentNode<
  BusinessPartnerPortalSalesInvoicePositionFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalSalesInvoicePositionFields on BusinessPartnerPortalSalesInvoicePosition {
    rowId
    salesInvoiceHeaderId
    salesInvoiceHeader {
      id
      rowId
      invoiceNumber
      externalId
      externalSystemCode
      invoiceDate
      dueDate
      status
      subtotal
      taxAmount
      discountAmount
      totalAmount
      paidAmount
      currencyCode
      paymentTermDays
      notes
      customerNotes
    }
    positionNumber
    description
    productCode
    quantity
    unitPrice
    discountPercent
    discountAmount
    taxPercent
    taxAmount
    subtotal
    positionTotal
    notes
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateSalesInvoicePositionsQuery,
  BusinessPartnerPortalPaginateSalesInvoicePositionsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateSalesInvoicePositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateSalesInvoicePositions(
      query: $query
      constraint: $constraint
    ) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BusinessPartnerPortalGetSalesInvoicePositionsQuery,
  BusinessPartnerPortalGetSalesInvoicePositionsQueryVariables
> = gql`
  query BusinessPartnerPortalGetSalesInvoicePositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetSalesInvoicePositions(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalSalesInvoicePositionFields
    }
  }
  ${businessPartnerPortalSalesInvoicePositionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindSalesInvoicePositionByIdQuery,
  BusinessPartnerPortalFindSalesInvoicePositionByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindSalesInvoicePositionById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindSalesInvoicePositionById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalSalesInvoicePositionFields
    }
  }
  ${businessPartnerPortalSalesInvoicePositionFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindSalesInvoicePositionQuery,
  BusinessPartnerPortalFindSalesInvoicePositionQueryVariables
> = gql`
  query BusinessPartnerPortalFindSalesInvoicePosition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindSalesInvoicePosition(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalSalesInvoicePositionFields
    }
  }
  ${businessPartnerPortalSalesInvoicePositionFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateSalesInvoicePositionMutation,
  BusinessPartnerPortalCreateSalesInvoicePositionMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateSalesInvoicePosition(
    $payload: BusinessPartnerPortalCreateSalesInvoicePositionInput!
  ) {
    businessPartnerPortalCreateSalesInvoicePosition(payload: $payload) {
      ...BusinessPartnerPortalSalesInvoicePositionFields
    }
  }
  ${businessPartnerPortalSalesInvoicePositionFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateSalesInvoicePositionByIdMutation,
  BusinessPartnerPortalUpdateSalesInvoicePositionByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateSalesInvoicePositionById(
    $payload: BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateSalesInvoicePositionById(
      payload: $payload
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalSalesInvoicePositionFields
    }
  }
  ${businessPartnerPortalSalesInvoicePositionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteSalesInvoicePositionByIdMutation,
  BusinessPartnerPortalDeleteSalesInvoicePositionByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteSalesInvoicePositionById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteSalesInvoicePositionById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalSalesInvoicePositionFields
    }
  }
  ${businessPartnerPortalSalesInvoicePositionFields}
`;
