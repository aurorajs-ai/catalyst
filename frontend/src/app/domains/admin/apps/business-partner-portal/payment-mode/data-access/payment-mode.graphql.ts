/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreatePaymentModeMutation,
  type BusinessPartnerPortalCreatePaymentModeMutationVariables,
  type BusinessPartnerPortalDeletePaymentModeByIdMutation,
  type BusinessPartnerPortalDeletePaymentModeByIdMutationVariables,
  type BusinessPartnerPortalFindPaymentModeByIdQuery,
  type BusinessPartnerPortalFindPaymentModeByIdQueryVariables,
  type BusinessPartnerPortalFindPaymentModeQuery,
  type BusinessPartnerPortalFindPaymentModeQueryVariables,
  type BusinessPartnerPortalGetPaymentModesQuery,
  type BusinessPartnerPortalGetPaymentModesQueryVariables,
  type BusinessPartnerPortalPaginatePaymentModesQuery,
  type BusinessPartnerPortalPaginatePaymentModesQueryVariables,
  type BusinessPartnerPortalPaymentModeFieldsFragment,
  type BusinessPartnerPortalUpdatePaymentModeByIdMutation,
  type BusinessPartnerPortalUpdatePaymentModeByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPaymentModeFields: TypedDocumentNode<
  BusinessPartnerPortalPaymentModeFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPaymentModeFields on BusinessPartnerPortalPaymentMode {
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
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginatePaymentModesQuery,
  BusinessPartnerPortalPaginatePaymentModesQueryVariables
> = gql`
  query BusinessPartnerPortalPaginatePaymentModes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePaymentModes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BusinessPartnerPortalGetPaymentModesQuery,
  BusinessPartnerPortalGetPaymentModesQueryVariables
> = gql`
  query BusinessPartnerPortalGetPaymentModes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPaymentModes(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPaymentModeFields
    }
  }
  ${businessPartnerPortalPaymentModeFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPaymentModeByIdQuery,
  BusinessPartnerPortalFindPaymentModeByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPaymentModeById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindPaymentModeById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPaymentModeFields
    }
  }
  ${businessPartnerPortalPaymentModeFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPaymentModeQuery,
  BusinessPartnerPortalFindPaymentModeQueryVariables
> = gql`
  query BusinessPartnerPortalFindPaymentMode(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPaymentMode(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPaymentModeFields
    }
  }
  ${businessPartnerPortalPaymentModeFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePaymentModeMutation,
  BusinessPartnerPortalCreatePaymentModeMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePaymentMode(
    $payload: BusinessPartnerPortalCreatePaymentModeInput!
  ) {
    businessPartnerPortalCreatePaymentMode(payload: $payload) {
      ...BusinessPartnerPortalPaymentModeFields
    }
  }
  ${businessPartnerPortalPaymentModeFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePaymentModeByIdMutation,
  BusinessPartnerPortalUpdatePaymentModeByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePaymentModeById(
    $payload: BusinessPartnerPortalUpdatePaymentModeByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePaymentModeById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalPaymentModeFields
    }
  }
  ${businessPartnerPortalPaymentModeFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeletePaymentModeByIdMutation,
  BusinessPartnerPortalDeletePaymentModeByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeletePaymentModeById($id: ID!, $constraint: QueryStatementInput) {
    businessPartnerPortalDeletePaymentModeById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalPaymentModeFields
    }
  }
  ${businessPartnerPortalPaymentModeFields}
`;
