/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-payment-method.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreatePartnerPaymentMethodMutation,
  type BusinessPartnerPortalCreatePartnerPaymentMethodMutationVariables,
  type BusinessPartnerPortalDeletePartnerPaymentMethodByIdMutation,
  type BusinessPartnerPortalDeletePartnerPaymentMethodByIdMutationVariables,
  type BusinessPartnerPortalFindPartnerPaymentMethodByIdQuery,
  type BusinessPartnerPortalFindPartnerPaymentMethodByIdQueryVariables,
  type BusinessPartnerPortalFindPartnerPaymentMethodQuery,
  type BusinessPartnerPortalFindPartnerPaymentMethodQueryVariables,
  type BusinessPartnerPortalGetPartnerPaymentMethodsQuery,
  type BusinessPartnerPortalGetPartnerPaymentMethodsQueryVariables,
  type BusinessPartnerPortalPaginatePartnerPaymentMethodsQuery,
  type BusinessPartnerPortalPaginatePartnerPaymentMethodsQueryVariables,
  type BusinessPartnerPortalPartnerPaymentMethodFieldsFragment,
  type BusinessPartnerPortalUpdatePartnerPaymentMethodByIdMutation,
  type BusinessPartnerPortalUpdatePartnerPaymentMethodByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPartnerPaymentMethodFields: TypedDocumentNode<
  BusinessPartnerPortalPartnerPaymentMethodFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPartnerPaymentMethodFields on BusinessPartnerPortalPartnerPaymentMethod {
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
  BusinessPartnerPortalPaginatePartnerPaymentMethodsQuery,
  BusinessPartnerPortalPaginatePartnerPaymentMethodsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginatePartnerPaymentMethods(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePartnerPaymentMethods(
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
  BusinessPartnerPortalGetPartnerPaymentMethodsQuery,
  BusinessPartnerPortalGetPartnerPaymentMethodsQueryVariables
> = gql`
  query BusinessPartnerPortalGetPartnerPaymentMethods(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPartnerPaymentMethods(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPartnerPaymentMethodFields
    }
  }
  ${businessPartnerPortalPartnerPaymentMethodFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPartnerPaymentMethodByIdQuery,
  BusinessPartnerPortalFindPartnerPaymentMethodByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPartnerPaymentMethodById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPartnerPaymentMethodById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPartnerPaymentMethodFields
    }
  }
  ${businessPartnerPortalPartnerPaymentMethodFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPartnerPaymentMethodQuery,
  BusinessPartnerPortalFindPartnerPaymentMethodQueryVariables
> = gql`
  query BusinessPartnerPortalFindPartnerPaymentMethod(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPartnerPaymentMethod(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPartnerPaymentMethodFields
    }
  }
  ${businessPartnerPortalPartnerPaymentMethodFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePartnerPaymentMethodMutation,
  BusinessPartnerPortalCreatePartnerPaymentMethodMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePartnerPaymentMethod(
    $payload: BusinessPartnerPortalCreatePartnerPaymentMethodInput!
  ) {
    businessPartnerPortalCreatePartnerPaymentMethod(payload: $payload) {
      ...BusinessPartnerPortalPartnerPaymentMethodFields
    }
  }
  ${businessPartnerPortalPartnerPaymentMethodFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePartnerPaymentMethodByIdMutation,
  BusinessPartnerPortalUpdatePartnerPaymentMethodByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePartnerPaymentMethodById(
    $payload: BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePartnerPaymentMethodById(
      payload: $payload
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalPartnerPaymentMethodFields
    }
  }
  ${businessPartnerPortalPartnerPaymentMethodFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeletePartnerPaymentMethodByIdMutation,
  BusinessPartnerPortalDeletePartnerPaymentMethodByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeletePartnerPaymentMethodById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePartnerPaymentMethodById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalPartnerPaymentMethodFields
    }
  }
  ${businessPartnerPortalPartnerPaymentMethodFields}
`;
