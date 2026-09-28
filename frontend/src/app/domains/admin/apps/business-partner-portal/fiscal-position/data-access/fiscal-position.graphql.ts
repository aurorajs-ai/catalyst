/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateFiscalPositionMutation,
  type BusinessPartnerPortalCreateFiscalPositionMutationVariables,
  type BusinessPartnerPortalDeleteFiscalPositionByIdMutation,
  type BusinessPartnerPortalDeleteFiscalPositionByIdMutationVariables,
  type BusinessPartnerPortalDeleteFiscalPositionsMutation,
  type BusinessPartnerPortalDeleteFiscalPositionsMutationVariables,
  type BusinessPartnerPortalFindFiscalPositionByIdQuery,
  type BusinessPartnerPortalFindFiscalPositionByIdQueryVariables,
  type BusinessPartnerPortalFindFiscalPositionQuery,
  type BusinessPartnerPortalFindFiscalPositionQueryVariables,
  type BusinessPartnerPortalFiscalPositionFieldsFragment,
  type BusinessPartnerPortalGetFiscalPositionsQuery,
  type BusinessPartnerPortalGetFiscalPositionsQueryVariables,
  type BusinessPartnerPortalPaginateFiscalPositionsQuery,
  type BusinessPartnerPortalPaginateFiscalPositionsQueryVariables,
  type BusinessPartnerPortalUpdateFiscalPositionByIdMutation,
  type BusinessPartnerPortalUpdateFiscalPositionByIdMutationVariables,
  type BusinessPartnerPortalUpdateFiscalPositionsMutation,
  type BusinessPartnerPortalUpdateFiscalPositionsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalFiscalPositionFields: TypedDocumentNode<
  BusinessPartnerPortalFiscalPositionFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalFiscalPositionFields on BusinessPartnerPortalFiscalPosition {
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
  BusinessPartnerPortalPaginateFiscalPositionsQuery,
  BusinessPartnerPortalPaginateFiscalPositionsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateFiscalPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateFiscalPositions(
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
  BusinessPartnerPortalGetFiscalPositionsQuery,
  BusinessPartnerPortalGetFiscalPositionsQueryVariables
> = gql`
  query BusinessPartnerPortalGetFiscalPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetFiscalPositions(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalFiscalPositionFields
    }
  }
  ${businessPartnerPortalFiscalPositionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindFiscalPositionByIdQuery,
  BusinessPartnerPortalFindFiscalPositionByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindFiscalPositionById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindFiscalPositionById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalFiscalPositionFields
    }
  }
  ${businessPartnerPortalFiscalPositionFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindFiscalPositionQuery,
  BusinessPartnerPortalFindFiscalPositionQueryVariables
> = gql`
  query BusinessPartnerPortalFindFiscalPosition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindFiscalPosition(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalFiscalPositionFields
    }
  }
  ${businessPartnerPortalFiscalPositionFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateFiscalPositionMutation,
  BusinessPartnerPortalCreateFiscalPositionMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateFiscalPosition(
    $payload: BusinessPartnerPortalCreateFiscalPositionInput!
  ) {
    businessPartnerPortalCreateFiscalPosition(payload: $payload) {
      ...BusinessPartnerPortalFiscalPositionFields
    }
  }
  ${businessPartnerPortalFiscalPositionFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateFiscalPositionByIdMutation,
  BusinessPartnerPortalUpdateFiscalPositionByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateFiscalPositionById(
    $payload: BusinessPartnerPortalUpdateFiscalPositionByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateFiscalPositionById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalFiscalPositionFields
    }
  }
  ${businessPartnerPortalFiscalPositionFields}
`;

export const updateMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateFiscalPositionsMutation,
  BusinessPartnerPortalUpdateFiscalPositionsMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateFiscalPositions(
    $payload: BusinessPartnerPortalUpdateFiscalPositionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateFiscalPositions(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalFiscalPositionFields
    }
  }
  ${businessPartnerPortalFiscalPositionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteFiscalPositionByIdMutation,
  BusinessPartnerPortalDeleteFiscalPositionByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteFiscalPositionById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteFiscalPositionById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalFiscalPositionFields
    }
  }
  ${businessPartnerPortalFiscalPositionFields}
`;

export const deleteMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteFiscalPositionsMutation,
  BusinessPartnerPortalDeleteFiscalPositionsMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteFiscalPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteFiscalPositions(query: $query, constraint: $constraint) {
      ...BusinessPartnerPortalFiscalPositionFields
    }
  }
  ${businessPartnerPortalFiscalPositionFields}
`;
