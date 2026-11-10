/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ProductionPlanningCreateIssueTypeMutation,
  type ProductionPlanningCreateIssueTypeMutationVariables,
  type ProductionPlanningDeleteIssueTypeByIdMutation,
  type ProductionPlanningDeleteIssueTypeByIdMutationVariables,
  type ProductionPlanningFindIssueTypeByIdQuery,
  type ProductionPlanningFindIssueTypeByIdQueryVariables,
  type ProductionPlanningFindIssueTypeQuery,
  type ProductionPlanningFindIssueTypeQueryVariables,
  type ProductionPlanningGetIssueTypesQuery,
  type ProductionPlanningGetIssueTypesQueryVariables,
  type ProductionPlanningIssueTypeFieldsFragment,
  type ProductionPlanningPaginateIssueTypesQuery,
  type ProductionPlanningPaginateIssueTypesQueryVariables,
  type ProductionPlanningUpdateIssueTypeByIdMutation,
  type ProductionPlanningUpdateIssueTypeByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const productionPlanningIssueTypeFields: TypedDocumentNode<
  ProductionPlanningIssueTypeFieldsFragment,
  unknown
> = gql`
  fragment ProductionPlanningIssueTypeFields on ProductionPlanningIssueType {
    rowId
    name
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ProductionPlanningPaginateIssueTypesQuery,
  ProductionPlanningPaginateIssueTypesQueryVariables
> = gql`
  query ProductionPlanningPaginateIssueTypes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateIssueTypes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ProductionPlanningGetIssueTypesQuery,
  ProductionPlanningGetIssueTypesQueryVariables
> = gql`
  query ProductionPlanningGetIssueTypes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetIssueTypes(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningIssueTypeFields
    }
  }
  ${productionPlanningIssueTypeFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ProductionPlanningFindIssueTypeByIdQuery,
  ProductionPlanningFindIssueTypeByIdQueryVariables
> = gql`
  query ProductionPlanningFindIssueTypeById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindIssueTypeById(id: $id, constraint: $constraint) {
      id
      ...ProductionPlanningIssueTypeFields
    }
  }
  ${productionPlanningIssueTypeFields}
`;

export const findQuery: TypedDocumentNode<
  ProductionPlanningFindIssueTypeQuery,
  ProductionPlanningFindIssueTypeQueryVariables
> = gql`
  query ProductionPlanningFindIssueType(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindIssueType(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningIssueTypeFields
    }
  }
  ${productionPlanningIssueTypeFields}
`;

export const createMutation: TypedDocumentNode<
  ProductionPlanningCreateIssueTypeMutation,
  ProductionPlanningCreateIssueTypeMutationVariables
> = gql`
  mutation ProductionPlanningCreateIssueType($payload: ProductionPlanningCreateIssueTypeInput!) {
    productionPlanningCreateIssueType(payload: $payload) {
      ...ProductionPlanningIssueTypeFields
    }
  }
  ${productionPlanningIssueTypeFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ProductionPlanningUpdateIssueTypeByIdMutation,
  ProductionPlanningUpdateIssueTypeByIdMutationVariables
> = gql`
  mutation ProductionPlanningUpdateIssueTypeById(
    $payload: ProductionPlanningUpdateIssueTypeByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateIssueTypeById(payload: $payload, constraint: $constraint) {
      ...ProductionPlanningIssueTypeFields
    }
  }
  ${productionPlanningIssueTypeFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ProductionPlanningDeleteIssueTypeByIdMutation,
  ProductionPlanningDeleteIssueTypeByIdMutationVariables
> = gql`
  mutation ProductionPlanningDeleteIssueTypeById($id: ID!, $constraint: QueryStatementInput) {
    productionPlanningDeleteIssueTypeById(id: $id, constraint: $constraint) {
      ...ProductionPlanningIssueTypeFields
    }
  }
  ${productionPlanningIssueTypeFields}
`;
