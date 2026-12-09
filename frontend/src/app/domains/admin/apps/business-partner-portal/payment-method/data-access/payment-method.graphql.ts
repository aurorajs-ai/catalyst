/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreatePaymentMethodMutation,
  type BusinessPartnerPortalCreatePaymentMethodMutationVariables,
  type BusinessPartnerPortalDeletePaymentMethodByIdMutation,
  type BusinessPartnerPortalDeletePaymentMethodByIdMutationVariables,
  type BusinessPartnerPortalFindPaymentMethodByIdQuery,
  type BusinessPartnerPortalFindPaymentMethodByIdQueryVariables,
  type BusinessPartnerPortalFindPaymentMethodQuery,
  type BusinessPartnerPortalFindPaymentMethodQueryVariables,
  type BusinessPartnerPortalGetPaymentMethodsQuery,
  type BusinessPartnerPortalGetPaymentMethodsQueryVariables,
  type BusinessPartnerPortalPaginatePaymentMethodsQuery,
  type BusinessPartnerPortalPaginatePaymentMethodsQueryVariables,
  type BusinessPartnerPortalPaymentMethodFieldsFragment,
  type BusinessPartnerPortalUpdatePaymentMethodByIdMutation,
  type BusinessPartnerPortalUpdatePaymentMethodByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPaymentMethodFields: TypedDocumentNode<
  BusinessPartnerPortalPaymentMethodFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPaymentMethodFields on BusinessPartnerPortalPaymentMethod {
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
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginatePaymentMethodsQuery,
  BusinessPartnerPortalPaginatePaymentMethodsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginatePaymentMethods(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePaymentMethods(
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
  BusinessPartnerPortalGetPaymentMethodsQuery,
  BusinessPartnerPortalGetPaymentMethodsQueryVariables
> = gql`
  query BusinessPartnerPortalGetPaymentMethods(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPaymentMethods(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPaymentMethodFields
    }
  }
  ${businessPartnerPortalPaymentMethodFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPaymentMethodByIdQuery,
  BusinessPartnerPortalFindPaymentMethodByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPaymentMethodById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindPaymentMethodById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPaymentMethodFields
    }
  }
  ${businessPartnerPortalPaymentMethodFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPaymentMethodQuery,
  BusinessPartnerPortalFindPaymentMethodQueryVariables
> = gql`
  query BusinessPartnerPortalFindPaymentMethod(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPaymentMethod(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPaymentMethodFields
    }
  }
  ${businessPartnerPortalPaymentMethodFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePaymentMethodMutation,
  BusinessPartnerPortalCreatePaymentMethodMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePaymentMethod(
    $payload: BusinessPartnerPortalCreatePaymentMethodInput!
  ) {
    businessPartnerPortalCreatePaymentMethod(payload: $payload) {
      ...BusinessPartnerPortalPaymentMethodFields
    }
  }
  ${businessPartnerPortalPaymentMethodFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePaymentMethodByIdMutation,
  BusinessPartnerPortalUpdatePaymentMethodByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePaymentMethodById(
    $payload: BusinessPartnerPortalUpdatePaymentMethodByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePaymentMethodById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalPaymentMethodFields
    }
  }
  ${businessPartnerPortalPaymentMethodFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeletePaymentMethodByIdMutation,
  BusinessPartnerPortalDeletePaymentMethodByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeletePaymentMethodById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePaymentMethodById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalPaymentMethodFields
    }
  }
  ${businessPartnerPortalPaymentMethodFields}
`;
