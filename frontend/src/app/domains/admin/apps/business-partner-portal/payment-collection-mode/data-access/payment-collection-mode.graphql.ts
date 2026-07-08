/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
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
  paymentModeId
  paymentMode {
    id
    rowId
    externalId
    code
    name
    description
    type
    isAccountNumberRequired
    isRoutingInfoRequired
    isRecurringSupported
    sort
    isActive
    meta
  }
  label
  accountNumber
  accountHolderName
  bankName
  routingNumber
  iban
  swiftCode
  currencyCode
  expirationDate
  isPrimary
  isActive
  notes
  lastUsedAt
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query BusinessPartnerPortalPaginatePaymentCollectionModes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePaymentCollectionModes(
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
  query BusinessPartnerPortalGetPaymentCollectionModes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPaymentCollectionModes(
      query: $query
      constraint: $constraint
    ) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query BusinessPartnerPortalFindPaymentCollectionModeById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPaymentCollectionModeById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query BusinessPartnerPortalFindPaymentCollectionMode(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPaymentCollectionMode(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation BusinessPartnerPortalCreatePaymentCollectionMode (
    $payload: BusinessPartnerPortalCreatePaymentCollectionModeInput!
  ) {
    businessPartnerPortalCreatePaymentCollectionMode (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation BusinessPartnerPortalCreatePaymentCollectionModes(
    $payload: [BusinessPartnerPortalCreatePaymentCollectionModeInput]!
  ) {
    businessPartnerPortalCreatePaymentCollectionModes(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation BusinessPartnerPortalUpdatePaymentCollectionModeById (
    $payload: BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePaymentCollectionModeById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation BusinessPartnerPortalUpdatePaymentCollectionModes (
    $payload: BusinessPartnerPortalUpdatePaymentCollectionModesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePaymentCollectionModes (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation BusinessPartnerPortalDeletePaymentCollectionModeById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePaymentCollectionModeById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation BusinessPartnerPortalDeletePaymentCollectionModes (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePaymentCollectionModes (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
