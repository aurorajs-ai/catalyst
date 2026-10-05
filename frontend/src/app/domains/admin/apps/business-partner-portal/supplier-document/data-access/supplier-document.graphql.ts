/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateSupplierDocumentMutation,
  type BusinessPartnerPortalCreateSupplierDocumentMutationVariables,
  type BusinessPartnerPortalCreateSupplierDocumentTenantMutation,
  type BusinessPartnerPortalCreateSupplierDocumentTenantMutationVariables,
  type BusinessPartnerPortalDeleteByIdSupplierDocumentTenantMutation,
  type BusinessPartnerPortalDeleteByIdSupplierDocumentTenantMutationVariables,
  type BusinessPartnerPortalDeleteSupplierDocumentByIdMutation,
  type BusinessPartnerPortalDeleteSupplierDocumentByIdMutationVariables,
  type BusinessPartnerPortalFindByIdSupplierDocumentTenantQuery,
  type BusinessPartnerPortalFindByIdSupplierDocumentTenantQueryVariables,
  type BusinessPartnerPortalFindSupplierDocumentByIdQuery,
  type BusinessPartnerPortalFindSupplierDocumentByIdQueryVariables,
  type BusinessPartnerPortalFindSupplierDocumentQuery,
  type BusinessPartnerPortalFindSupplierDocumentQueryVariables,
  type BusinessPartnerPortalGetSupplierDocumentsQuery,
  type BusinessPartnerPortalGetSupplierDocumentsQueryVariables,
  type BusinessPartnerPortalPaginateSupplierDocumentsQuery,
  type BusinessPartnerPortalPaginateSupplierDocumentsQueryVariables,
  type BusinessPartnerPortalPaginateSupplierDocumentTenantQuery,
  type BusinessPartnerPortalPaginateSupplierDocumentTenantQueryVariables,
  type BusinessPartnerPortalRecoverSupplierDocumentMutation,
  type BusinessPartnerPortalRecoverSupplierDocumentMutationVariables,
  type BusinessPartnerPortalRejectSupplierDocumentMutation,
  type BusinessPartnerPortalRejectSupplierDocumentMutationVariables,
  type BusinessPartnerPortalSupplierDocumentFieldsFragment,
  type BusinessPartnerPortalUpdateSupplierDocumentByIdMutation,
  type BusinessPartnerPortalUpdateSupplierDocumentByIdMutationVariables,
  type BusinessPartnerPortalUploadFilesSupplierDocumentMutation,
  type BusinessPartnerPortalUploadFilesSupplierDocumentMutationVariables,
  type BusinessPartnerPortalUploadFilesSupplierDocumentTenantMutation,
  type BusinessPartnerPortalUploadFilesSupplierDocumentTenantMutationVariables,
  type BusinessPartnerPortalValidateSupplierDocumentMutation,
  type BusinessPartnerPortalValidateSupplierDocumentMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalSupplierDocumentFields: TypedDocumentNode<
  BusinessPartnerPortalSupplierDocumentFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalSupplierDocumentFields on BusinessPartnerPortalSupplierDocument {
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
    legalEntityId
    legalEntity {
      id
      rowId
      code
      externalId
      name
      legalName
      tin
      registrationNumber
      addressLine1
      addressLine2
      city
      postalCode
      mailboxAddress
      isConfigurationComplete
      isActive
      meta
    }
    receptionChannel
    documentNumber
    documentType
    status
    classification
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
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateSupplierDocumentsQuery,
  BusinessPartnerPortalPaginateSupplierDocumentsQueryVariables
> = gql`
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

export const getQuery: TypedDocumentNode<
  BusinessPartnerPortalGetSupplierDocumentsQuery,
  BusinessPartnerPortalGetSupplierDocumentsQueryVariables
> = gql`
  query BusinessPartnerPortalGetSupplierDocuments(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetSupplierDocuments(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalSupplierDocumentFields
    }
  }
  ${businessPartnerPortalSupplierDocumentFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindSupplierDocumentByIdQuery,
  BusinessPartnerPortalFindSupplierDocumentByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindSupplierDocumentById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindSupplierDocumentById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalSupplierDocumentFields
    }
  }
  ${businessPartnerPortalSupplierDocumentFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindSupplierDocumentQuery,
  BusinessPartnerPortalFindSupplierDocumentQueryVariables
> = gql`
  query BusinessPartnerPortalFindSupplierDocument(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindSupplierDocument(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalSupplierDocumentFields
    }
  }
  ${businessPartnerPortalSupplierDocumentFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateSupplierDocumentMutation,
  BusinessPartnerPortalCreateSupplierDocumentMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateSupplierDocument(
    $payload: BusinessPartnerPortalCreateSupplierDocumentInput!
  ) {
    businessPartnerPortalCreateSupplierDocument(payload: $payload) {
      ...BusinessPartnerPortalSupplierDocumentFields
    }
  }
  ${businessPartnerPortalSupplierDocumentFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateSupplierDocumentByIdMutation,
  BusinessPartnerPortalUpdateSupplierDocumentByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateSupplierDocumentById(
    $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateSupplierDocumentById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalSupplierDocumentFields
    }
  }
  ${businessPartnerPortalSupplierDocumentFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteSupplierDocumentByIdMutation,
  BusinessPartnerPortalDeleteSupplierDocumentByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteSupplierDocumentById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteSupplierDocumentById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalSupplierDocumentFields
    }
  }
  ${businessPartnerPortalSupplierDocumentFields}
`;

// Queries additionalApis
export const paginateSupplierDocumentTenantQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateSupplierDocumentTenantQuery,
  BusinessPartnerPortalPaginateSupplierDocumentTenantQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateSupplierDocumentTenant(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalPaginateSupplierDocumentTenant(query: $query, constraint: $constraint) {
      ...BusinessPartnerPortalSupplierDocumentFields
    }
  }
  ${businessPartnerPortalSupplierDocumentFields}
`;
export const findByIdSupplierDocumentTenantQuery: TypedDocumentNode<
  BusinessPartnerPortalFindByIdSupplierDocumentTenantQuery,
  BusinessPartnerPortalFindByIdSupplierDocumentTenantQueryVariables
> = gql`
  query BusinessPartnerPortalFindByIdSupplierDocumentTenant(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalFindByIdSupplierDocumentTenant(query: $query, constraint: $constraint) {
      ...BusinessPartnerPortalSupplierDocumentFields
    }
  }
  ${businessPartnerPortalSupplierDocumentFields}
`;
// Mutation additionalApis
export const createSupplierDocumentTenantMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateSupplierDocumentTenantMutation,
  BusinessPartnerPortalCreateSupplierDocumentTenantMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateSupplierDocumentTenant(
    $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalCreateSupplierDocumentTenant(payload: $payload, constraint: $constraint)
  }
`;
export const deleteByIdSupplierDocumentTenantMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteByIdSupplierDocumentTenantMutation,
  BusinessPartnerPortalDeleteByIdSupplierDocumentTenantMutationVariables
> = gql`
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
// static-graphql-documents (R2 additionalApi follow-up): the CLI's generic additionalApi
// template always emits `payload: <Bc>Update<Mod>ByIdInput!` + a phantom `constraint` arg + no
// selection on an OBJECT return — wrong on all 3 counts for these 2 endpoints (real signature:
// `payload: BusinessPartnerPortalUploadFilesSupplierDocument(Tenant)Input!`, no `constraint`,
// returns `BusinessPartnerPortalSupplierDocument` which needs a subfield selection). No separate
// hand-written document exists — `supplier-document-actions.fetcher.ts`'s
// `mutateUploadFilesSupplierDocument` consumes THIS export directly and already sends only
// `{ payload }` (no constraint), so this is a minimal correction to match both the schema and
// the existing caller, not a redesign.
export const uploadFilesSupplierDocumentTenantMutation: TypedDocumentNode<
  BusinessPartnerPortalUploadFilesSupplierDocumentTenantMutation,
  BusinessPartnerPortalUploadFilesSupplierDocumentTenantMutationVariables
> = gql`
  mutation BusinessPartnerPortalUploadFilesSupplierDocumentTenant(
    $payload: BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput!
  ) {
    businessPartnerPortalUploadFilesSupplierDocumentTenant(payload: $payload) {
      ...BusinessPartnerPortalSupplierDocumentFields
    }
  }
  ${businessPartnerPortalSupplierDocumentFields}
`;
export const uploadFilesSupplierDocumentMutation: TypedDocumentNode<
  BusinessPartnerPortalUploadFilesSupplierDocumentMutation,
  BusinessPartnerPortalUploadFilesSupplierDocumentMutationVariables
> = gql`
  mutation BusinessPartnerPortalUploadFilesSupplierDocument(
    $payload: BusinessPartnerPortalUploadFilesSupplierDocumentInput!
  ) {
    businessPartnerPortalUploadFilesSupplierDocument(payload: $payload) {
      ...BusinessPartnerPortalSupplierDocumentFields
    }
  }
  ${businessPartnerPortalSupplierDocumentFields}
`;
export const rejectSupplierDocumentMutation: TypedDocumentNode<
  BusinessPartnerPortalRejectSupplierDocumentMutation,
  BusinessPartnerPortalRejectSupplierDocumentMutationVariables
> = gql`
  mutation BusinessPartnerPortalRejectSupplierDocument(
    $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalRejectSupplierDocument(payload: $payload, constraint: $constraint)
  }
`;
export const validateSupplierDocumentMutation: TypedDocumentNode<
  BusinessPartnerPortalValidateSupplierDocumentMutation,
  BusinessPartnerPortalValidateSupplierDocumentMutationVariables
> = gql`
  mutation BusinessPartnerPortalValidateSupplierDocument(
    $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalValidateSupplierDocument(payload: $payload, constraint: $constraint)
  }
`;
export const recoverSupplierDocumentMutation: TypedDocumentNode<
  BusinessPartnerPortalRecoverSupplierDocumentMutation,
  BusinessPartnerPortalRecoverSupplierDocumentMutationVariables
> = gql`
  mutation BusinessPartnerPortalRecoverSupplierDocument(
    $payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalRecoverSupplierDocument(payload: $payload, constraint: $constraint)
  }
`;
