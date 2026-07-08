/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  tenantId
  tenant {
    id
    rowId
    name
    code
    logo
    isActive
    meta
  }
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
  purchaseInvoiceHeaderId
  purchaseInvoiceHeader {
    id
    rowId
    invoiceNumber
    supplierInvoiceNumber
    externalId
    externalSystemCode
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
  }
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
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query BusinessPartnerPortalPaginateSupplierDocuments(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateSupplierDocuments(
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
  query BusinessPartnerPortalGetSupplierDocuments(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetSupplierDocuments(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query BusinessPartnerPortalFindSupplierDocumentById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindSupplierDocumentById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query BusinessPartnerPortalFindSupplierDocument(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindSupplierDocument(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation BusinessPartnerPortalCreateSupplierDocument (
    $payload: BusinessPartnerPortalCreateSupplierDocumentInput!
  ) {
    businessPartnerPortalCreateSupplierDocument (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation BusinessPartnerPortalCreateSupplierDocuments(
    $payload: [BusinessPartnerPortalCreateSupplierDocumentInput]!
  ) {
    businessPartnerPortalCreateSupplierDocuments(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation BusinessPartnerPortalUpdateSupplierDocumentById (
    $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateSupplierDocumentById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation BusinessPartnerPortalUpdateSupplierDocuments (
    $payload: BusinessPartnerPortalUpdateSupplierDocumentsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateSupplierDocuments (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation BusinessPartnerPortalDeleteSupplierDocumentById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteSupplierDocumentById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation BusinessPartnerPortalDeleteSupplierDocuments (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteSupplierDocuments (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Queries additionalApis
export const paginateSupplierDocumentTenantQuery = gql`
  query BusinessPartnerPortalPaginateSupplierDocumentTenant (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalPaginateSupplierDocumentTenant (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const findByIdSupplierDocumentTenantQuery = gql`
  query BusinessPartnerPortalFindByIdSupplierDocumentTenant (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalFindByIdSupplierDocumentTenant (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Mutation additionalApis
export const createSupplierDocumentTenantMutation = gql`
  mutation BusinessPartnerPortalCreateSupplierDocumentTenant(
    $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalCreateSupplierDocumentTenant(payload: $payload, constraint: $constraint)
  }
`;

export const deleteByIdSupplierDocumentTenantMutation = gql`
  mutation BusinessPartnerPortalDeleteByIdSupplierDocumentTenant(
    $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteByIdSupplierDocumentTenant(
      payload: $payload
      constraint: $constraint
    )
  }
`;

// NOTE: hand-fixed (not CLI-regenerated) — the scaffolded variables below used
// $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!, which has no
// `files` slot and doesn't match the backend's hand-authored upload-files input
// types (see business-partner-portal-supplier-document.graphql). Both mutations
// return the full BusinessPartnerPortalSupplierDocument (not a bare boolean), so
// the client gets the persisted `file` back — select ${fields} accordingly.
export const uploadFilesSupplierDocumentTenantMutation = gql`
  mutation BusinessPartnerPortalUploadFilesSupplierDocumentTenant(
    $payload: BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput!
  ) {
    businessPartnerPortalUploadFilesSupplierDocumentTenant(payload: $payload) {
      ${fields}
    }
  }
`;

export const uploadFilesSupplierDocumentMutation = gql`
  mutation BusinessPartnerPortalUploadFilesSupplierDocument(
    $payload: BusinessPartnerPortalUploadFilesSupplierDocumentInput!
  ) {
    businessPartnerPortalUploadFilesSupplierDocument(payload: $payload) {
      ${fields}
    }
  }
`;

export const rejectSupplierDocumentMutation = gql`
  mutation BusinessPartnerPortalRejectSupplierDocument(
    $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalRejectSupplierDocument(payload: $payload, constraint: $constraint)
  }
`;

export const validateSupplierDocumentMutation = gql`
  mutation BusinessPartnerPortalValidateSupplierDocument(
    $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalValidateSupplierDocument(payload: $payload, constraint: $constraint)
  }
`;

export const recoverSupplierDocumentMutation = gql`
  mutation BusinessPartnerPortalRecoverSupplierDocument(
    $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalRecoverSupplierDocument(payload: $payload, constraint: $constraint)
  }
`;
