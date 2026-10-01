/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-tax-breakdown.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownMutation,
  type BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownMutationVariables,
  type BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdMutation,
  type BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdMutationVariables,
  type BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdQuery,
  type BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdQueryVariables,
  type BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownQuery,
  type BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownQueryVariables,
  type BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsQuery,
  type BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsQueryVariables,
  type BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsQuery,
  type BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsQueryVariables,
  type BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldsFragment,
  type BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdMutation,
  type BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPurchaseInvoiceTaxBreakdownFields: TypedDocumentNode<
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFields on BusinessPartnerPortalPurchaseInvoiceTaxBreakdown {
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
    taxId
    tax {
      id
      rowId
      externalId
      code
      name
      percentage
      category
      scope
      isActive
    }
    label
    percentage
    base
    amount
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsQuery,
  BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdowns(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePurchaseInvoiceTaxBreakdowns(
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
  BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsQuery,
  BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsQueryVariables
> = gql`
  query BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdowns(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPurchaseInvoiceTaxBreakdowns(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceTaxBreakdownFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdQuery,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoiceTaxBreakdownById(
      id: $id
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceTaxBreakdownFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownQuery,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownQueryVariables
> = gql`
  query BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdown(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoiceTaxBreakdown(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceTaxBreakdownFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownMutation,
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdown(
    $payload: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput!
  ) {
    businessPartnerPortalCreatePurchaseInvoiceTaxBreakdown(payload: $payload) {
      ...BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceTaxBreakdownFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdMutation,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownById(
    $payload: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownById(
      payload: $payload
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceTaxBreakdownFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdMutation,
  BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePurchaseInvoiceTaxBreakdownById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceTaxBreakdownFields}
`;
