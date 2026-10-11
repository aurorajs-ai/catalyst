/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreatePurchaseInvoiceHeaderMutation,
  type BusinessPartnerPortalCreatePurchaseInvoiceHeaderMutationVariables,
  type BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdMutation,
  type BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdMutationVariables,
  type BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdQuery,
  type BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdQueryVariables,
  type BusinessPartnerPortalFindPurchaseInvoiceHeaderQuery,
  type BusinessPartnerPortalFindPurchaseInvoiceHeaderQueryVariables,
  type BusinessPartnerPortalGetPurchaseInvoiceHeadersQuery,
  type BusinessPartnerPortalGetPurchaseInvoiceHeadersQueryVariables,
  type BusinessPartnerPortalPaginatePurchaseInvoiceHeadersQuery,
  type BusinessPartnerPortalPaginatePurchaseInvoiceHeadersQueryVariables,
  type BusinessPartnerPortalPurchaseInvoiceHeaderFieldsFragment,
  type BusinessPartnerPortalTransitionPurchaseInvoiceHeaderMutation,
  type BusinessPartnerPortalTransitionPurchaseInvoiceHeaderMutationVariables,
  type BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdMutation,
  type BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPurchaseInvoiceHeaderFields: TypedDocumentNode<
  BusinessPartnerPortalPurchaseInvoiceHeaderFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPurchaseInvoiceHeaderFields on BusinessPartnerPortalPurchaseInvoiceHeader {
    rowId
    invoiceNumber
    supplierInvoiceNumber
    externalId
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
      sendWithUnmatchedTaxes
      rowAmountTolerance
      totalAmountTolerance
      isActive
      meta
    }
    fiscalPositionId
    fiscalPosition {
      id
      rowId
      code
      name
      description
      isActive
    }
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
    state {
      id
      rowId
      code
      name
      color
      isInitial
      isMinimum
      sort
      # #region customizations
      # The list filters by the category of the state; the code is what the backend reasons on.
      category {
        id
        code
        label
      }
      # #endregion customizations
    }
    subtotal
    taxAmount
    discountAmount
    totalAmount
    paidAmount
    currencyCode
    paymentMethodLabel
    paymentMethodId
    paymentMethod {
      id
      rowId
      externalId
      code
      name
      description
      type
      direction
      isAccountNumberRequired
      isRoutingInfoRequired
      isRecurringSupported
      sort
      isActive
      meta
    }
    paymentTermDays
    notes
    approvalNotes
    supplierDocument {
      id
      rowId
      receptionChannel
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
  BusinessPartnerPortalPaginatePurchaseInvoiceHeadersQuery,
  BusinessPartnerPortalPaginatePurchaseInvoiceHeadersQueryVariables
> = gql`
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

export const getQuery: TypedDocumentNode<
  BusinessPartnerPortalGetPurchaseInvoiceHeadersQuery,
  BusinessPartnerPortalGetPurchaseInvoiceHeadersQueryVariables
> = gql`
  query BusinessPartnerPortalGetPurchaseInvoiceHeaders(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPurchaseInvoiceHeaders(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdQuery,
  BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPurchaseInvoiceHeaderById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoiceHeaderById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
      # #region customizations
      # The generator does not emit one-to-many navigations: the invoice detail reads its state
      # history (written by the automation state machine) and its trace for the timeline.
      stateHistories {
        id
        rowId
        isAutomatic
        accountId
        account {
          id
          username
          user {
            id
            name
          }
        }
        createdAt
        fromState {
          id
          name
          color
        }
        toState {
          id
          name
          color
        }
      }
      traces {
        id
        rowId
        eventType
        accountId
        account {
          id
          username
          user {
            id
            name
          }
        }
        detail
        createdAt
      }
      # #endregion customizations
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPurchaseInvoiceHeaderQuery,
  BusinessPartnerPortalFindPurchaseInvoiceHeaderQueryVariables
> = gql`
  query BusinessPartnerPortalFindPurchaseInvoiceHeader(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPurchaseInvoiceHeader(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderMutation,
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePurchaseInvoiceHeader(
    $payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput!
  ) {
    businessPartnerPortalCreatePurchaseInvoiceHeader(payload: $payload) {
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdMutation,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePurchaseInvoiceHeaderById(
    $payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePurchaseInvoiceHeaderById(
      payload: $payload
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdMutation,
  BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeletePurchaseInvoiceHeaderById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePurchaseInvoiceHeaderById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;

// Mutation additionalApis
// MANUALLY MAINTAINED — re-apply after regen: the scaffold reuses the update input and returns a
// boolean, while the operation takes BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput and
// returns the invoice.
export const transitionPurchaseInvoiceHeaderMutation: TypedDocumentNode<
  BusinessPartnerPortalTransitionPurchaseInvoiceHeaderMutation,
  BusinessPartnerPortalTransitionPurchaseInvoiceHeaderMutationVariables
> = gql`
  mutation BusinessPartnerPortalTransitionPurchaseInvoiceHeader(
    $payload: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput!
  ) {
    businessPartnerPortalTransitionPurchaseInvoiceHeader(payload: $payload) {
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;
