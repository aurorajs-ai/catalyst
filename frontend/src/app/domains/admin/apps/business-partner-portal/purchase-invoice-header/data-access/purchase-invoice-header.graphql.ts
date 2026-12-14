/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderMutation,
  type BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderMutationVariables,
  type BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdMutation,
  type BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdMutationVariables,
  type BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdQuery,
  type BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdQueryVariables,
  type BusinessPartnerPortalFindPurchaseInvoiceHeaderQuery,
  type BusinessPartnerPortalFindPurchaseInvoiceHeaderQueryVariables,
  type BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderMutation,
  type BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderMutationVariables,
  type BusinessPartnerPortalGetPurchaseInvoiceHeadersQuery,
  type BusinessPartnerPortalGetPurchaseInvoiceHeadersQueryVariables,
  type BusinessPartnerPortalPaginatePurchaseInvoiceHeadersQuery,
  type BusinessPartnerPortalPaginatePurchaseInvoiceHeadersQueryVariables,
  type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderQuery,
  type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderQueryVariables,
  type BusinessPartnerPortalPurchaseInvoiceHeaderFieldsFragment,
  type BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderMutation,
  type BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderMutationVariables,
  type BusinessPartnerPortalReprocessPurchaseInvoiceHeaderMutation,
  type BusinessPartnerPortalReprocessPurchaseInvoiceHeaderMutationVariables,
  type BusinessPartnerPortalSavePurchaseInvoiceHeaderMutation,
  type BusinessPartnerPortalSavePurchaseInvoiceHeaderMutationVariables,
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
    originalSupplierInvoiceNumber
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
      nameI18n
      translatedLocales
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
    erpStatusId
    erpStatus {
      id
      rowId
      code
      nameI18n
      translatedLocales
      color
      isInitial
      isMinimum
      sort
    }
    issues
    stepTwoDiscrepancies
    subtotal
    taxAmount
    hasManualTaxAmounts
    isDoubtResolved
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
    extractedData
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
      # The supplier name lives in the tenant of the business partner.
      businessPartner {
        id
        tenant {
          id
          name
        }
      }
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
          nameI18n
          translatedLocales
          color
        }
        toState {
          id
          code
          nameI18n
          translatedLocales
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
      decisions {
        id
        rowId
        accountId
        account {
          id
          username
          user {
            id
            name
          }
        }
        entity {
          id
          entityType
        }
        contentHash
        stoppedAtRuleId
        facts
        rules
        createdAt
      }
      # The review screen edits the lines and the breakdown: both are one-to-many navigations the
      # generator does not emit. The resolver asks for them in constraint.relations.
      positions {
        id
        rowId
        positionNumber
        description
        productCode
        quantity
        unitPrice
        discountPercent
        discountAmount
        positionTotal
        taxes {
          id
          taxId
          label
          percentage
          amount
        }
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
      taxBreakdowns {
        id
        taxId
        label
        percentage
        base
        amount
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

// The three flow actions of the review screen. Each takes only the invoice id and returns the
// invoice as the operation left it.
// MANUALLY MAINTAINED — re-apply after regen: the scaffold reuses the update input (and, for
// reprocess, returns a boolean) instead of the id-only input and the invoice.
export const reprocessPurchaseInvoiceHeaderMutation: TypedDocumentNode<
  BusinessPartnerPortalReprocessPurchaseInvoiceHeaderMutation,
  BusinessPartnerPortalReprocessPurchaseInvoiceHeaderMutationVariables
> = gql`
  mutation BusinessPartnerPortalReprocessPurchaseInvoiceHeader(
    $payload: BusinessPartnerPortalReprocessPurchaseInvoiceHeaderInput!
  ) {
    businessPartnerPortalReprocessPurchaseInvoiceHeader(payload: $payload) {
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;

export const forceDuplicatePurchaseInvoiceHeaderMutation: TypedDocumentNode<
  BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderMutation,
  BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderMutationVariables
> = gql`
  mutation BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeader(
    $payload: BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderInput!
  ) {
    businessPartnerPortalForceDuplicatePurchaseInvoiceHeader(payload: $payload) {
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;

export const acceptReviewPurchaseInvoiceHeaderMutation: TypedDocumentNode<
  BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderMutation,
  BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderMutationVariables
> = gql`
  mutation BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeader(
    $payload: BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderInput!
  ) {
    businessPartnerPortalAcceptReviewPurchaseInvoiceHeader(payload: $payload) {
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;

export const releaseHoldPurchaseInvoiceHeaderMutation: TypedDocumentNode<
  BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderMutation,
  BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderMutationVariables
> = gql`
  mutation BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeader(
    $payload: BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderInput!
  ) {
    businessPartnerPortalReleaseHoldPurchaseInvoiceHeader(payload: $payload) {
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;

// Query additionalApis
// MANUALLY MAINTAINED — re-apply after regen: the scaffold reuses the paginate arguments and returns
// a list, while the operation takes BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput and
// returns every amount, warning and tax id verdict the review screen shows (it writes nothing).
export const previewPurchaseInvoiceHeaderQuery: TypedDocumentNode<
  BusinessPartnerPortalPreviewPurchaseInvoiceHeaderQuery,
  BusinessPartnerPortalPreviewPurchaseInvoiceHeaderQueryVariables
> = gql`
  query BusinessPartnerPortalPreviewPurchaseInvoiceHeader(
    $payload: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput!
  ) {
    businessPartnerPortalPreviewPurchaseInvoiceHeader(payload: $payload) {
      positions {
        id
        positionTotal
        discountPercent
        discountAmount
        taxes {
          id
          taxId
          label
          percentage
          amount
        }
      }
      taxBreakdowns {
        key
        taxId
        label
        percentage
        base
        amount
      }
      subtotal
      taxAmount
      totalAmount
      unassignedReadTaxBreakdowns {
        label
        percentage
        base
        amount
      }
      warnings {
        code
        rowKind
        rowId
        detail
      }
      supplierTin {
        verdict
        readTin
        masterTin
      }
      legalEntityTin {
        verdict
        readTin
        masterTin
      }
    }
  }
`;

// MANUALLY MAINTAINED — re-apply after regen: the scaffold reuses the update input and returns a
// boolean, while the operation takes BusinessPartnerPortalSavePurchaseInvoiceHeaderInput (the whole
// edited invoice) and returns the saved invoice.
export const savePurchaseInvoiceHeaderMutation: TypedDocumentNode<
  BusinessPartnerPortalSavePurchaseInvoiceHeaderMutation,
  BusinessPartnerPortalSavePurchaseInvoiceHeaderMutationVariables
> = gql`
  mutation BusinessPartnerPortalSavePurchaseInvoiceHeader(
    $payload: BusinessPartnerPortalSavePurchaseInvoiceHeaderInput!
  ) {
    businessPartnerPortalSavePurchaseInvoiceHeader(payload: $payload) {
      id
      ...BusinessPartnerPortalPurchaseInvoiceHeaderFields
      # #region customizations
      positions {
        id
        rowId
        positionNumber
        description
        productCode
        quantity
        unitPrice
        discountPercent
        discountAmount
        positionTotal
        taxes {
          id
          taxId
          label
          percentage
          amount
        }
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
      taxBreakdowns {
        id
        taxId
        label
        percentage
        base
        amount
      }
      # #endregion customizations
    }
  }
  ${businessPartnerPortalPurchaseInvoiceHeaderFields}
`;
