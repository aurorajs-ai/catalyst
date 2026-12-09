/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationFindStateMachineCategoryByIdQuery,
  type AutomationFindStateMachineCategoryByIdQueryVariables,
  type AutomationFindStateMachineCategoryQuery,
  type AutomationFindStateMachineCategoryQueryVariables,
  type AutomationGetStateMachineCategoriesQuery,
  type AutomationGetStateMachineCategoriesQueryVariables,
  type AutomationPaginateStateMachineCategoriesQuery,
  type AutomationPaginateStateMachineCategoriesQueryVariables,
  type AutomationStateMachineCategoryFieldsFragment,
  type AutomationUpdateStateMachineCategoryByIdMutation,
  type AutomationUpdateStateMachineCategoryByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationStateMachineCategoryFields: TypedDocumentNode<
  AutomationStateMachineCategoryFieldsFragment,
  unknown
> = gql`
  fragment AutomationStateMachineCategoryFields on AutomationStateMachineCategory {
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
  AutomationPaginateStateMachineCategoriesQuery,
  AutomationPaginateStateMachineCategoriesQueryVariables
> = gql`
  query AutomationPaginateStateMachineCategories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateStateMachineCategories(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetStateMachineCategoriesQuery,
  AutomationGetStateMachineCategoriesQueryVariables
> = gql`
  query AutomationGetStateMachineCategories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetStateMachineCategories(query: $query, constraint: $constraint) {
      id
      ...AutomationStateMachineCategoryFields
    }
  }
  ${automationStateMachineCategoryFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindStateMachineCategoryByIdQuery,
  AutomationFindStateMachineCategoryByIdQueryVariables
> = gql`
  query AutomationFindStateMachineCategoryById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindStateMachineCategoryById(id: $id, constraint: $constraint) {
      id
      ...AutomationStateMachineCategoryFields
    }
  }
  ${automationStateMachineCategoryFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindStateMachineCategoryQuery,
  AutomationFindStateMachineCategoryQueryVariables
> = gql`
  query AutomationFindStateMachineCategory(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindStateMachineCategory(query: $query, constraint: $constraint) {
      id
      ...AutomationStateMachineCategoryFields
    }
  }
  ${automationStateMachineCategoryFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateStateMachineCategoryByIdMutation,
  AutomationUpdateStateMachineCategoryByIdMutationVariables
> = gql`
  mutation AutomationUpdateStateMachineCategoryById(
    $payload: AutomationUpdateStateMachineCategoryByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateStateMachineCategoryById(payload: $payload, constraint: $constraint) {
      ...AutomationStateMachineCategoryFields
    }
  }
  ${automationStateMachineCategoryFields}
`;
