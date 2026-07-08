/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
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
`;

// default methods
export const paginationQuery = gql`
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

export const getQuery = gql`
  query BusinessPartnerPortalGetSalesInvoiceHeaders(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetSalesInvoiceHeaders(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query BusinessPartnerPortalFindSalesInvoiceHeaderById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindSalesInvoiceHeaderById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query BusinessPartnerPortalFindSalesInvoiceHeader(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindSalesInvoiceHeader(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation BusinessPartnerPortalCreateSalesInvoiceHeader (
    $payload: BusinessPartnerPortalCreateSalesInvoiceHeaderInput!
  ) {
    businessPartnerPortalCreateSalesInvoiceHeader (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation BusinessPartnerPortalCreateSalesInvoiceHeaders(
    $payload: [BusinessPartnerPortalCreateSalesInvoiceHeaderInput]!
  ) {
    businessPartnerPortalCreateSalesInvoiceHeaders(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation BusinessPartnerPortalUpdateSalesInvoiceHeaderById (
    $payload: BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateSalesInvoiceHeaderById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation BusinessPartnerPortalUpdateSalesInvoiceHeaders (
    $payload: BusinessPartnerPortalUpdateSalesInvoiceHeadersInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateSalesInvoiceHeaders (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation BusinessPartnerPortalDeleteSalesInvoiceHeaderById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteSalesInvoiceHeaderById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation BusinessPartnerPortalDeleteSalesInvoiceHeaders (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteSalesInvoiceHeaders (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
