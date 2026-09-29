/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsFindStateMachineCategoryByIdQuery,
  type ToolsFindStateMachineCategoryByIdQueryVariables,
  type ToolsFindStateMachineCategoryQuery,
  type ToolsFindStateMachineCategoryQueryVariables,
  type ToolsGetStateMachineCategoriesQuery,
  type ToolsGetStateMachineCategoriesQueryVariables,
  type ToolsPaginateStateMachineCategoriesQuery,
  type ToolsPaginateStateMachineCategoriesQueryVariables,
  type ToolsStateMachineCategoryFieldsFragment,
  type ToolsUpdateStateMachineCategoryByIdMutation,
  type ToolsUpdateStateMachineCategoryByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsStateMachineCategoryFields: TypedDocumentNode<
  ToolsStateMachineCategoryFieldsFragment,
  unknown
> = gql`
  fragment ToolsStateMachineCategoryFields on ToolsStateMachineCategory {
    rowId
    machineId
    machine {
      id
      rowId
      entityType
      label
    }
    code
    label
    sort
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateStateMachineCategoriesQuery,
  ToolsPaginateStateMachineCategoriesQueryVariables
> = gql`
  query ToolsPaginateStateMachineCategories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateStateMachineCategories(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetStateMachineCategoriesQuery,
  ToolsGetStateMachineCategoriesQueryVariables
> = gql`
  query ToolsGetStateMachineCategories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: toolsGetStateMachineCategories(query: $query, constraint: $constraint) {
      id
      ...ToolsStateMachineCategoryFields
    }
  }
  ${toolsStateMachineCategoryFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindStateMachineCategoryByIdQuery,
  ToolsFindStateMachineCategoryByIdQueryVariables
> = gql`
  query ToolsFindStateMachineCategoryById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindStateMachineCategoryById(id: $id, constraint: $constraint) {
      id
      ...ToolsStateMachineCategoryFields
    }
  }
  ${toolsStateMachineCategoryFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindStateMachineCategoryQuery,
  ToolsFindStateMachineCategoryQueryVariables
> = gql`
  query ToolsFindStateMachineCategory(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: toolsFindStateMachineCategory(query: $query, constraint: $constraint) {
      id
      ...ToolsStateMachineCategoryFields
    }
  }
  ${toolsStateMachineCategoryFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateStateMachineCategoryByIdMutation,
  ToolsUpdateStateMachineCategoryByIdMutationVariables
> = gql`
  mutation ToolsUpdateStateMachineCategoryById(
    $payload: ToolsUpdateStateMachineCategoryByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateStateMachineCategoryById(payload: $payload, constraint: $constraint) {
      ...ToolsStateMachineCategoryFields
    }
  }
  ${toolsStateMachineCategoryFields}
`;
