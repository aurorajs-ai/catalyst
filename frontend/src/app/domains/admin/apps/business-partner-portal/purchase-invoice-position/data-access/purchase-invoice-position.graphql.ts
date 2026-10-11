/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreatePurchaseInvoicePositionMutation,
  type BusinessPartnerPortalCreatePurchaseInvoicePositionMutationVariables,
  type BusinessPartnerPortalDeletePurchaseInvoicePositionByIdMutation,
  type BusinessPartnerPortalDeletePurchaseInvoicePositionByIdMutationVariables,
  type BusinessPartnerPortalFindPurchaseInvoicePositionByIdQuery,
  type BusinessPartnerPortalFindPurchaseInvoicePositionByIdQueryVariables,
  type BusinessPartnerPortalFindPurchaseInvoicePositionQuery,
  type BusinessPartnerPortalFindPurchaseInvoicePositionQueryVariables,
  type BusinessPartnerPortalGetPurchaseInvoicePositionsQuery,
  type BusinessPartnerPortalGetPurchaseInvoicePositionsQueryVariables,
  type BusinessPartnerPortalPaginatePurchaseInvoicePositionsQuery,
  type BusinessPartnerPortalPaginatePurchaseInvoicePositionsQueryVariables,
  type BusinessPartnerPortalPurchaseInvoicePositionFieldsFragment,
  type BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdMutation,
  type BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPurchaseInvoicePositionFields: TypedDocumentNode<
  BusinessPartnerPortalPurchaseInvoicePositionFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPurchaseInvoicePositionFields on BusinessPartnerPortalPurchaseInvoicePosition {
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
      stateId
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
    positionNumber
    description
    productCode
    quantity
    unitPrice
    discountPercent
    discountAmount
    subtotal
    positionTotal
    expenseCategory
    notes
    meta
    createdAt
    updatedAt
    customFieldValues {
      id
      definitionId
      valueText
      valueNumber
      valueDate
      valueBoolean
      valueOptionId
      valueOptionIds
    }
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginatePurchaseInvoicePositionsQuery,
  BusinessPartnerPortalPaginatePurchaseInvoicePositionsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginatePurchaseInvoicePositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePurchaseInvoicePositions(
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
  BusinessPartnerPortalGetPurchaseInvoicePositionsQuery,
  BusinessPartnerPortalGetPurchaseInvoicePositionsQueryVariables
> = gql`
  query BusinessPartnerPortalGetPurchaseInvoicePositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPurchaseInvoicePositions(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPurchaseInvoicePositionFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPurchaseInvoicePositionByIdQuery,
  BusinessPartnerPortalFindPurchaseInvoicePositionByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPurchaseInvoicePositionById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoicePositionById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPurchaseInvoicePositionFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPurchaseInvoicePositionQuery,
  BusinessPartnerPortalFindPurchaseInvoicePositionQueryVariables
> = gql`
  query BusinessPartnerPortalFindPurchaseInvoicePosition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoicePosition(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPurchaseInvoicePositionFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePurchaseInvoicePositionMutation,
  BusinessPartnerPortalCreatePurchaseInvoicePositionMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePurchaseInvoicePosition(
    $payload: BusinessPartnerPortalCreatePurchaseInvoicePositionInput!
  ) {
    businessPartnerPortalCreatePurchaseInvoicePosition(payload: $payload) {
      ...BusinessPartnerPortalPurchaseInvoicePositionFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdMutation,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePurchaseInvoicePositionById(
    $payload: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePurchaseInvoicePositionById(
      payload: $payload
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalPurchaseInvoicePositionFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeletePurchaseInvoicePositionByIdMutation,
  BusinessPartnerPortalDeletePurchaseInvoicePositionByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeletePurchaseInvoicePositionById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePurchaseInvoicePositionById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalPurchaseInvoicePositionFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionFields}
`;
