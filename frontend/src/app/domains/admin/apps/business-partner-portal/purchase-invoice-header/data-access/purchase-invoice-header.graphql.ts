/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  invoiceNumber
  supplierInvoiceNumber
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
  receivedDate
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
  approvalNotes
  supplierDocument {
    id
    rowId
    documentNumber
    documentType
    status
    file
    fileHash
    supplierInvoiceNumber
    supplierInvoiceDate
    supplierInvoiceAmount
    currencyCode
    externalDocumentId
    externalCompanyCode
    externalProcessingStatus
    ocrConfidenceScore
    ocrData
    sentForProcessingAt
    processedAt
    linkedAt
    errorCode
    errorMessage
    retryCount
    lastRetryAt
    notes
    supplierNotes
    rejectionNotes
    isArchived
  }
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query BusinessPartnerPortalPaginatePurchaseInvoiceHeaders(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePurchaseInvoiceHeaders(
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
  query BusinessPartnerPortalGetPurchaseInvoiceHeaders(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPurchaseInvoiceHeaders(
      query: $query
      constraint: $constraint
    ) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query BusinessPartnerPortalFindPurchaseInvoiceHeaderById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoiceHeaderById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query BusinessPartnerPortalFindPurchaseInvoiceHeader(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoiceHeader(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation BusinessPartnerPortalCreatePurchaseInvoiceHeader (
    $payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput!
  ) {
    businessPartnerPortalCreatePurchaseInvoiceHeader (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation BusinessPartnerPortalCreatePurchaseInvoiceHeaders(
    $payload: [BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput]!
  ) {
    businessPartnerPortalCreatePurchaseInvoiceHeaders(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation BusinessPartnerPortalUpdatePurchaseInvoiceHeaderById (
    $payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePurchaseInvoiceHeaderById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation BusinessPartnerPortalUpdatePurchaseInvoiceHeaders (
    $payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeadersInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePurchaseInvoiceHeaders (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation BusinessPartnerPortalDeletePurchaseInvoiceHeaderById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePurchaseInvoiceHeaderById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation BusinessPartnerPortalDeletePurchaseInvoiceHeaders (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePurchaseInvoiceHeaders (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
