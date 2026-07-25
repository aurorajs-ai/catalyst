/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateSalesInvoiceHeaderMutation,
  type BusinessPartnerPortalCreateSalesInvoiceHeaderMutationVariables,
  type BusinessPartnerPortalDeleteSalesInvoiceHeaderByIdMutation,
  type BusinessPartnerPortalDeleteSalesInvoiceHeaderByIdMutationVariables,
  type BusinessPartnerPortalFindSalesInvoiceHeaderByIdQuery,
  type BusinessPartnerPortalFindSalesInvoiceHeaderByIdQueryVariables,
  type BusinessPartnerPortalFindSalesInvoiceHeaderQuery,
  type BusinessPartnerPortalFindSalesInvoiceHeaderQueryVariables,
  type BusinessPartnerPortalGetSalesInvoiceHeadersQuery,
  type BusinessPartnerPortalGetSalesInvoiceHeadersQueryVariables,
  type BusinessPartnerPortalPaginateSalesInvoiceHeadersQuery,
  type BusinessPartnerPortalPaginateSalesInvoiceHeadersQueryVariables,
  type BusinessPartnerPortalSalesInvoiceHeaderFieldsFragment,
  type BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdMutation,
  type BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalSalesInvoiceHeaderFields: TypedDocumentNode<
  BusinessPartnerPortalSalesInvoiceHeaderFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalSalesInvoiceHeaderFields on BusinessPartnerPortalSalesInvoiceHeader {
    rowId
    invoiceNumber
    externalId
    externalSystemCode
    businessPartnerId
    businessPartner {
      id
      rowId
      externalId
      type
      tin
      email
      website
      phone
      phoneCountryPrefix
      phoneSanitized
      meta
    }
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
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateSalesInvoiceHeadersQuery,
  BusinessPartnerPortalPaginateSalesInvoiceHeadersQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateSalesInvoiceHeaders(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateSalesInvoiceHeaders(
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
  BusinessPartnerPortalGetSalesInvoiceHeadersQuery,
  BusinessPartnerPortalGetSalesInvoiceHeadersQueryVariables
> = gql`
  query BusinessPartnerPortalGetSalesInvoiceHeaders(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetSalesInvoiceHeaders(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalSalesInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalSalesInvoiceHeaderFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindSalesInvoiceHeaderByIdQuery,
  BusinessPartnerPortalFindSalesInvoiceHeaderByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindSalesInvoiceHeaderById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindSalesInvoiceHeaderById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalSalesInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalSalesInvoiceHeaderFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindSalesInvoiceHeaderQuery,
  BusinessPartnerPortalFindSalesInvoiceHeaderQueryVariables
> = gql`
  query BusinessPartnerPortalFindSalesInvoiceHeader(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindSalesInvoiceHeader(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalSalesInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalSalesInvoiceHeaderFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateSalesInvoiceHeaderMutation,
  BusinessPartnerPortalCreateSalesInvoiceHeaderMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateSalesInvoiceHeader(
    $payload: BusinessPartnerPortalCreateSalesInvoiceHeaderInput!
  ) {
    businessPartnerPortalCreateSalesInvoiceHeader(payload: $payload) {
      ...BusinessPartnerPortalSalesInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalSalesInvoiceHeaderFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdMutation,
  BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateSalesInvoiceHeaderById(
    $payload: BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateSalesInvoiceHeaderById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalSalesInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalSalesInvoiceHeaderFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteSalesInvoiceHeaderByIdMutation,
  BusinessPartnerPortalDeleteSalesInvoiceHeaderByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteSalesInvoiceHeaderById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteSalesInvoiceHeaderById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalSalesInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalSalesInvoiceHeaderFields}
`;
