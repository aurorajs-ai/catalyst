/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FiscalCreateTaxGroupMutation,
  type FiscalCreateTaxGroupMutationVariables,
  type FiscalDeleteTaxGroupByIdMutation,
  type FiscalDeleteTaxGroupByIdMutationVariables,
  type FiscalDeleteTaxGroupsMutation,
  type FiscalDeleteTaxGroupsMutationVariables,
  type FiscalFindTaxGroupByIdQuery,
  type FiscalFindTaxGroupByIdQueryVariables,
  type FiscalFindTaxGroupQuery,
  type FiscalFindTaxGroupQueryVariables,
  type FiscalGetTaxGroupsQuery,
  type FiscalGetTaxGroupsQueryVariables,
  type FiscalPaginateTaxGroupsQuery,
  type FiscalPaginateTaxGroupsQueryVariables,
  type FiscalTaxGroupFieldsFragment,
  type FiscalUpdateTaxGroupByIdMutation,
  type FiscalUpdateTaxGroupByIdMutationVariables,
  type FiscalUpdateTaxGroupsMutation,
  type FiscalUpdateTaxGroupsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fiscalTaxGroupFields: TypedDocumentNode<FiscalTaxGroupFieldsFragment, unknown> = gql`
  fragment FiscalTaxGroupFields on FiscalTaxGroup {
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
  FiscalPaginateTaxGroupsQuery,
  FiscalPaginateTaxGroupsQueryVariables
> = gql`
  query FiscalPaginateTaxGroups($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: fiscalPaginateTaxGroups(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  FiscalGetTaxGroupsQuery,
  FiscalGetTaxGroupsQueryVariables
> = gql`
  query FiscalGetTaxGroups($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: fiscalGetTaxGroups(query: $query, constraint: $constraint) {
      id
      ...FiscalTaxGroupFields
    }
  }
  ${fiscalTaxGroupFields}
`;

export const findByIdQuery: TypedDocumentNode<
  FiscalFindTaxGroupByIdQuery,
  FiscalFindTaxGroupByIdQueryVariables
> = gql`
  query FiscalFindTaxGroupById($id: ID, $constraint: QueryStatementInput) {
    object: fiscalFindTaxGroupById(id: $id, constraint: $constraint) {
      id
      ...FiscalTaxGroupFields
    }
  }
  ${fiscalTaxGroupFields}
`;

export const findQuery: TypedDocumentNode<
  FiscalFindTaxGroupQuery,
  FiscalFindTaxGroupQueryVariables
> = gql`
  query FiscalFindTaxGroup($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: fiscalFindTaxGroup(query: $query, constraint: $constraint) {
      id
      ...FiscalTaxGroupFields
    }
  }
  ${fiscalTaxGroupFields}
`;

export const createMutation: TypedDocumentNode<
  FiscalCreateTaxGroupMutation,
  FiscalCreateTaxGroupMutationVariables
> = gql`
  mutation FiscalCreateTaxGroup($payload: FiscalCreateTaxGroupInput!) {
    fiscalCreateTaxGroup(payload: $payload) {
      ...FiscalTaxGroupFields
    }
  }
  ${fiscalTaxGroupFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  FiscalUpdateTaxGroupByIdMutation,
  FiscalUpdateTaxGroupByIdMutationVariables
> = gql`
  mutation FiscalUpdateTaxGroupById(
    $payload: FiscalUpdateTaxGroupByIdInput!
    $constraint: QueryStatementInput
  ) {
    fiscalUpdateTaxGroupById(payload: $payload, constraint: $constraint) {
      ...FiscalTaxGroupFields
    }
  }
  ${fiscalTaxGroupFields}
`;

export const updateMutation: TypedDocumentNode<
  FiscalUpdateTaxGroupsMutation,
  FiscalUpdateTaxGroupsMutationVariables
> = gql`
  mutation FiscalUpdateTaxGroups(
    $payload: FiscalUpdateTaxGroupsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fiscalUpdateTaxGroups(payload: $payload, query: $query, constraint: $constraint) {
      ...FiscalTaxGroupFields
    }
  }
  ${fiscalTaxGroupFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  FiscalDeleteTaxGroupByIdMutation,
  FiscalDeleteTaxGroupByIdMutationVariables
> = gql`
  mutation FiscalDeleteTaxGroupById($id: ID!, $constraint: QueryStatementInput) {
    fiscalDeleteTaxGroupById(id: $id, constraint: $constraint) {
      ...FiscalTaxGroupFields
    }
  }
  ${fiscalTaxGroupFields}
`;

export const deleteMutation: TypedDocumentNode<
  FiscalDeleteTaxGroupsMutation,
  FiscalDeleteTaxGroupsMutationVariables
> = gql`
  mutation FiscalDeleteTaxGroups($query: QueryStatementInput, $constraint: QueryStatementInput) {
    fiscalDeleteTaxGroups(query: $query, constraint: $constraint) {
      ...FiscalTaxGroupFields
    }
  }
  ${fiscalTaxGroupFields}
`;
