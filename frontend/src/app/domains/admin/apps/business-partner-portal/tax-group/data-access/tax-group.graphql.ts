/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateTaxGroupMutation,
  type BusinessPartnerPortalCreateTaxGroupMutationVariables,
  type BusinessPartnerPortalDeleteTaxGroupByIdMutation,
  type BusinessPartnerPortalDeleteTaxGroupByIdMutationVariables,
  type BusinessPartnerPortalDeleteTaxGroupsMutation,
  type BusinessPartnerPortalDeleteTaxGroupsMutationVariables,
  type BusinessPartnerPortalFindTaxGroupByIdQuery,
  type BusinessPartnerPortalFindTaxGroupByIdQueryVariables,
  type BusinessPartnerPortalFindTaxGroupQuery,
  type BusinessPartnerPortalFindTaxGroupQueryVariables,
  type BusinessPartnerPortalGetTaxGroupsQuery,
  type BusinessPartnerPortalGetTaxGroupsQueryVariables,
  type BusinessPartnerPortalPaginateTaxGroupsQuery,
  type BusinessPartnerPortalPaginateTaxGroupsQueryVariables,
  type BusinessPartnerPortalTaxGroupFieldsFragment,
  type BusinessPartnerPortalUpdateTaxGroupByIdMutation,
  type BusinessPartnerPortalUpdateTaxGroupByIdMutationVariables,
  type BusinessPartnerPortalUpdateTaxGroupsMutation,
  type BusinessPartnerPortalUpdateTaxGroupsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalTaxGroupFields: TypedDocumentNode<
  BusinessPartnerPortalTaxGroupFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalTaxGroupFields on BusinessPartnerPortalTaxGroup {
    rowId
    code
    name
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateTaxGroupsQuery,
  BusinessPartnerPortalPaginateTaxGroupsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateTaxGroups(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateTaxGroups(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BusinessPartnerPortalGetTaxGroupsQuery,
  BusinessPartnerPortalGetTaxGroupsQueryVariables
> = gql`
  query BusinessPartnerPortalGetTaxGroups(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetTaxGroups(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalTaxGroupFields
    }
  }
  ${businessPartnerPortalTaxGroupFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindTaxGroupByIdQuery,
  BusinessPartnerPortalFindTaxGroupByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindTaxGroupById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindTaxGroupById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalTaxGroupFields
    }
  }
  ${businessPartnerPortalTaxGroupFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindTaxGroupQuery,
  BusinessPartnerPortalFindTaxGroupQueryVariables
> = gql`
  query BusinessPartnerPortalFindTaxGroup(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindTaxGroup(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalTaxGroupFields
    }
  }
  ${businessPartnerPortalTaxGroupFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateTaxGroupMutation,
  BusinessPartnerPortalCreateTaxGroupMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateTaxGroup(
    $payload: BusinessPartnerPortalCreateTaxGroupInput!
  ) {
    businessPartnerPortalCreateTaxGroup(payload: $payload) {
      ...BusinessPartnerPortalTaxGroupFields
    }
  }
  ${businessPartnerPortalTaxGroupFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateTaxGroupByIdMutation,
  BusinessPartnerPortalUpdateTaxGroupByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateTaxGroupById(
    $payload: BusinessPartnerPortalUpdateTaxGroupByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateTaxGroupById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalTaxGroupFields
    }
  }
  ${businessPartnerPortalTaxGroupFields}
`;

export const updateMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateTaxGroupsMutation,
  BusinessPartnerPortalUpdateTaxGroupsMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateTaxGroups(
    $payload: BusinessPartnerPortalUpdateTaxGroupsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateTaxGroups(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalTaxGroupFields
    }
  }
  ${businessPartnerPortalTaxGroupFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteTaxGroupByIdMutation,
  BusinessPartnerPortalDeleteTaxGroupByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteTaxGroupById($id: ID!, $constraint: QueryStatementInput) {
    businessPartnerPortalDeleteTaxGroupById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalTaxGroupFields
    }
  }
  ${businessPartnerPortalTaxGroupFields}
`;

export const deleteMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteTaxGroupsMutation,
  BusinessPartnerPortalDeleteTaxGroupsMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteTaxGroups(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteTaxGroups(query: $query, constraint: $constraint) {
      ...BusinessPartnerPortalTaxGroupFields
    }
  }
  ${businessPartnerPortalTaxGroupFields}
`;
