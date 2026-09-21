/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateOperationTypeMutation,
  type BusinessPartnerPortalCreateOperationTypeMutationVariables,
  type BusinessPartnerPortalDeleteOperationTypeByIdMutation,
  type BusinessPartnerPortalDeleteOperationTypeByIdMutationVariables,
  type BusinessPartnerPortalDeleteOperationTypesMutation,
  type BusinessPartnerPortalDeleteOperationTypesMutationVariables,
  type BusinessPartnerPortalFindOperationTypeByIdQuery,
  type BusinessPartnerPortalFindOperationTypeByIdQueryVariables,
  type BusinessPartnerPortalFindOperationTypeQuery,
  type BusinessPartnerPortalFindOperationTypeQueryVariables,
  type BusinessPartnerPortalGetOperationTypesQuery,
  type BusinessPartnerPortalGetOperationTypesQueryVariables,
  type BusinessPartnerPortalOperationTypeFieldsFragment,
  type BusinessPartnerPortalPaginateOperationTypesQuery,
  type BusinessPartnerPortalPaginateOperationTypesQueryVariables,
  type BusinessPartnerPortalUpdateOperationTypeByIdMutation,
  type BusinessPartnerPortalUpdateOperationTypeByIdMutationVariables,
  type BusinessPartnerPortalUpdateOperationTypesMutation,
  type BusinessPartnerPortalUpdateOperationTypesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalOperationTypeFields: TypedDocumentNode<
  BusinessPartnerPortalOperationTypeFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalOperationTypeFields on BusinessPartnerPortalOperationType {
    rowId
    code
    name
    description
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateOperationTypesQuery,
  BusinessPartnerPortalPaginateOperationTypesQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateOperationTypes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateOperationTypes(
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
  BusinessPartnerPortalGetOperationTypesQuery,
  BusinessPartnerPortalGetOperationTypesQueryVariables
> = gql`
  query BusinessPartnerPortalGetOperationTypes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetOperationTypes(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalOperationTypeFields
    }
  }
  ${businessPartnerPortalOperationTypeFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindOperationTypeByIdQuery,
  BusinessPartnerPortalFindOperationTypeByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindOperationTypeById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindOperationTypeById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalOperationTypeFields
    }
  }
  ${businessPartnerPortalOperationTypeFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindOperationTypeQuery,
  BusinessPartnerPortalFindOperationTypeQueryVariables
> = gql`
  query BusinessPartnerPortalFindOperationType(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindOperationType(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalOperationTypeFields
    }
  }
  ${businessPartnerPortalOperationTypeFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateOperationTypeMutation,
  BusinessPartnerPortalCreateOperationTypeMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateOperationType(
    $payload: BusinessPartnerPortalCreateOperationTypeInput!
  ) {
    businessPartnerPortalCreateOperationType(payload: $payload) {
      ...BusinessPartnerPortalOperationTypeFields
    }
  }
  ${businessPartnerPortalOperationTypeFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateOperationTypeByIdMutation,
  BusinessPartnerPortalUpdateOperationTypeByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateOperationTypeById(
    $payload: BusinessPartnerPortalUpdateOperationTypeByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateOperationTypeById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalOperationTypeFields
    }
  }
  ${businessPartnerPortalOperationTypeFields}
`;

export const updateMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateOperationTypesMutation,
  BusinessPartnerPortalUpdateOperationTypesMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateOperationTypes(
    $payload: BusinessPartnerPortalUpdateOperationTypesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateOperationTypes(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalOperationTypeFields
    }
  }
  ${businessPartnerPortalOperationTypeFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteOperationTypeByIdMutation,
  BusinessPartnerPortalDeleteOperationTypeByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteOperationTypeById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteOperationTypeById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalOperationTypeFields
    }
  }
  ${businessPartnerPortalOperationTypeFields}
`;

export const deleteMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteOperationTypesMutation,
  BusinessPartnerPortalDeleteOperationTypesMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteOperationTypes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteOperationTypes(query: $query, constraint: $constraint) {
      ...BusinessPartnerPortalOperationTypeFields
    }
  }
  ${businessPartnerPortalOperationTypeFields}
`;
