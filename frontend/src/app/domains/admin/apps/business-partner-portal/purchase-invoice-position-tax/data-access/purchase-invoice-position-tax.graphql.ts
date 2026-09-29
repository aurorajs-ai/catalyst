/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position-tax.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreatePurchaseInvoicePositionTaxMutation,
  type BusinessPartnerPortalCreatePurchaseInvoicePositionTaxMutationVariables,
  type BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdMutation,
  type BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdMutationVariables,
  type BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdQuery,
  type BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdQueryVariables,
  type BusinessPartnerPortalFindPurchaseInvoicePositionTaxQuery,
  type BusinessPartnerPortalFindPurchaseInvoicePositionTaxQueryVariables,
  type BusinessPartnerPortalGetPurchaseInvoicePositionTaxesQuery,
  type BusinessPartnerPortalGetPurchaseInvoicePositionTaxesQueryVariables,
  type BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesQuery,
  type BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesQueryVariables,
  type BusinessPartnerPortalPurchaseInvoicePositionTaxFieldsFragment,
  type BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdMutation,
  type BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPurchaseInvoicePositionTaxFields: TypedDocumentNode<
  BusinessPartnerPortalPurchaseInvoicePositionTaxFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPurchaseInvoicePositionTaxFields on BusinessPartnerPortalPurchaseInvoicePositionTax {
    rowId
    purchaseInvoicePositionId
    purchaseInvoicePosition {
      id
      rowId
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
    amount
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesQuery,
  BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesQueryVariables
> = gql`
  query BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePurchaseInvoicePositionTaxes(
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
  BusinessPartnerPortalGetPurchaseInvoicePositionTaxesQuery,
  BusinessPartnerPortalGetPurchaseInvoicePositionTaxesQueryVariables
> = gql`
  query BusinessPartnerPortalGetPurchaseInvoicePositionTaxes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPurchaseInvoicePositionTaxes(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPurchaseInvoicePositionTaxFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionTaxFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdQuery,
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPurchaseInvoicePositionTaxById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoicePositionTaxById(
      id: $id
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPurchaseInvoicePositionTaxFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionTaxFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxQuery,
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxQueryVariables
> = gql`
  query BusinessPartnerPortalFindPurchaseInvoicePositionTax(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoicePositionTax(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPurchaseInvoicePositionTaxFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionTaxFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePurchaseInvoicePositionTaxMutation,
  BusinessPartnerPortalCreatePurchaseInvoicePositionTaxMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePurchaseInvoicePositionTax(
    $payload: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput!
  ) {
    businessPartnerPortalCreatePurchaseInvoicePositionTax(payload: $payload) {
      ...BusinessPartnerPortalPurchaseInvoicePositionTaxFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionTaxFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdMutation,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxById(
    $payload: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePurchaseInvoicePositionTaxById(
      payload: $payload
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalPurchaseInvoicePositionTaxFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionTaxFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdMutation,
  BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeletePurchaseInvoicePositionTaxById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePurchaseInvoicePositionTaxById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalPurchaseInvoicePositionTaxFields
    }
  }
  ${businessPartnerPortalPurchaseInvoicePositionTaxFields}
`;
