/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalFindPurchaseInvoiceTraceByIdQuery,
  type BusinessPartnerPortalFindPurchaseInvoiceTraceByIdQueryVariables,
  type BusinessPartnerPortalFindPurchaseInvoiceTraceQuery,
  type BusinessPartnerPortalFindPurchaseInvoiceTraceQueryVariables,
  type BusinessPartnerPortalGetPurchaseInvoiceTracesQuery,
  type BusinessPartnerPortalGetPurchaseInvoiceTracesQueryVariables,
  type BusinessPartnerPortalPaginatePurchaseInvoiceTracesQuery,
  type BusinessPartnerPortalPaginatePurchaseInvoiceTracesQueryVariables,
  type BusinessPartnerPortalPurchaseInvoiceTraceFieldsFragment,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPurchaseInvoiceTraceFields: TypedDocumentNode<
  BusinessPartnerPortalPurchaseInvoiceTraceFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPurchaseInvoiceTraceFields on BusinessPartnerPortalPurchaseInvoiceTrace {
    rowId
    purchaseInvoiceHeaderId
    purchaseInvoiceHeader {
      id
      rowId
      invoiceNumber
      supplierInvoiceNumber
      externalId
      supplierLegalName
      supplierTin
      supplierAddressLine1
      supplierAddressLine2
      supplierCity
      supplierPostalCode
      supplierProvince
      supplierCountryCode
      legalEntityLegalName
      legalEntityTin
      invoiceDate
      registrationDate
      receivedDate
      dueDate
      subtotal
      taxAmount
      discountAmount
      totalAmount
      paidAmount
      currencyCode
      paymentMethodLabel
      paymentTermDays
      notes
      approvalNotes
      meta
    }
    eventType
    accountId
    detail
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginatePurchaseInvoiceTracesQuery,
  BusinessPartnerPortalPaginatePurchaseInvoiceTracesQueryVariables
> = gql`
  query BusinessPartnerPortalPaginatePurchaseInvoiceTraces(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePurchaseInvoiceTraces(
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
  BusinessPartnerPortalGetPurchaseInvoiceTracesQuery,
  BusinessPartnerPortalGetPurchaseInvoiceTracesQueryVariables
> = gql`
  query BusinessPartnerPortalGetPurchaseInvoiceTraces(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPurchaseInvoiceTraces(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPurchaseInvoiceTraceFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceTraceFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPurchaseInvoiceTraceByIdQuery,
  BusinessPartnerPortalFindPurchaseInvoiceTraceByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPurchaseInvoiceTraceById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoiceTraceById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPurchaseInvoiceTraceFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceTraceFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPurchaseInvoiceTraceQuery,
  BusinessPartnerPortalFindPurchaseInvoiceTraceQueryVariables
> = gql`
  query BusinessPartnerPortalFindPurchaseInvoiceTrace(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoiceTrace(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPurchaseInvoiceTraceFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceTraceFields}
`;
