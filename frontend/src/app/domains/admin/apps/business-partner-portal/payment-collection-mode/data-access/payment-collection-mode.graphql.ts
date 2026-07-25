/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreatePaymentCollectionModeMutation,
  type BusinessPartnerPortalCreatePaymentCollectionModeMutationVariables,
  type BusinessPartnerPortalDeletePaymentCollectionModeByIdMutation,
  type BusinessPartnerPortalDeletePaymentCollectionModeByIdMutationVariables,
  type BusinessPartnerPortalFindPaymentCollectionModeByIdQuery,
  type BusinessPartnerPortalFindPaymentCollectionModeByIdQueryVariables,
  type BusinessPartnerPortalFindPaymentCollectionModeQuery,
  type BusinessPartnerPortalFindPaymentCollectionModeQueryVariables,
  type BusinessPartnerPortalGetPaymentCollectionModesQuery,
  type BusinessPartnerPortalGetPaymentCollectionModesQueryVariables,
  type BusinessPartnerPortalPaginatePaymentCollectionModesQuery,
  type BusinessPartnerPortalPaginatePaymentCollectionModesQueryVariables,
  type BusinessPartnerPortalPaymentCollectionModeFieldsFragment,
  type BusinessPartnerPortalUpdatePaymentCollectionModeByIdMutation,
  type BusinessPartnerPortalUpdatePaymentCollectionModeByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPaymentCollectionModeFields: TypedDocumentNode<
  BusinessPartnerPortalPaymentCollectionModeFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPaymentCollectionModeFields on BusinessPartnerPortalPaymentCollectionMode {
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
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginatePaymentCollectionModesQuery,
  BusinessPartnerPortalPaginatePaymentCollectionModesQueryVariables
> = gql`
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

export const getQuery: TypedDocumentNode<
  BusinessPartnerPortalGetPaymentCollectionModesQuery,
  BusinessPartnerPortalGetPaymentCollectionModesQueryVariables
> = gql`
  query BusinessPartnerPortalGetPaymentCollectionModes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPaymentCollectionModes(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPaymentCollectionModeFields
    }
  }
  ${businessPartnerPortalPaymentCollectionModeFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPaymentCollectionModeByIdQuery,
  BusinessPartnerPortalFindPaymentCollectionModeByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPaymentCollectionModeById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPaymentCollectionModeById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPaymentCollectionModeFields
    }
  }
  ${businessPartnerPortalPaymentCollectionModeFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPaymentCollectionModeQuery,
  BusinessPartnerPortalFindPaymentCollectionModeQueryVariables
> = gql`
  query BusinessPartnerPortalFindPaymentCollectionMode(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPaymentCollectionMode(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPaymentCollectionModeFields
    }
  }
  ${businessPartnerPortalPaymentCollectionModeFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePaymentCollectionModeMutation,
  BusinessPartnerPortalCreatePaymentCollectionModeMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePaymentCollectionMode(
    $payload: BusinessPartnerPortalCreatePaymentCollectionModeInput!
  ) {
    businessPartnerPortalCreatePaymentCollectionMode(payload: $payload) {
      ...BusinessPartnerPortalPaymentCollectionModeFields
    }
  }
  ${businessPartnerPortalPaymentCollectionModeFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePaymentCollectionModeByIdMutation,
  BusinessPartnerPortalUpdatePaymentCollectionModeByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePaymentCollectionModeById(
    $payload: BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePaymentCollectionModeById(
      payload: $payload
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalPaymentCollectionModeFields
    }
  }
  ${businessPartnerPortalPaymentCollectionModeFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeletePaymentCollectionModeByIdMutation,
  BusinessPartnerPortalDeletePaymentCollectionModeByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeletePaymentCollectionModeById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePaymentCollectionModeById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalPaymentCollectionModeFields
    }
  }
  ${businessPartnerPortalPaymentCollectionModeFields}
`;
