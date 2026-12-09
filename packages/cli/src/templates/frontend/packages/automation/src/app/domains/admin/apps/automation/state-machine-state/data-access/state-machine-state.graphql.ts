/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationCreateStateMachineStateMutation,
  type AutomationCreateStateMachineStateMutationVariables,
  type AutomationDeleteStateMachineStateByIdMutation,
  type AutomationDeleteStateMachineStateByIdMutationVariables,
  type AutomationFindStateMachineStateByIdQuery,
  type AutomationFindStateMachineStateByIdQueryVariables,
  type AutomationFindStateMachineStateQuery,
  type AutomationFindStateMachineStateQueryVariables,
  type AutomationGetStateMachineStatesQuery,
  type AutomationGetStateMachineStatesQueryVariables,
  type AutomationPaginateStateMachineStatesQuery,
  type AutomationPaginateStateMachineStatesQueryVariables,
  type AutomationStateMachineStateFieldsFragment,
  type AutomationUpdateStateMachineStateByIdMutation,
  type AutomationUpdateStateMachineStateByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationStateMachineStateFields: TypedDocumentNode<
  AutomationStateMachineStateFieldsFragment,
  unknown
> = gql`
  fragment AutomationStateMachineStateFields on AutomationStateMachineState {
    rowId
    machineId
    machine {
      id
      rowId
      entityType
      label
    }
    categoryId
    category {
      id
      rowId
      code
      label
      sort
    }
    code
    nameI18n
    color
    isInitial
    isMinimum
    sort
    createdAt
    updatedAt
    translatedLocales
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateStateMachineStatesQuery,
  AutomationPaginateStateMachineStatesQueryVariables
> = gql`
  query AutomationPaginateStateMachineStates(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateStateMachineStates(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetStateMachineStatesQuery,
  AutomationGetStateMachineStatesQueryVariables
> = gql`
  query AutomationGetStateMachineStates(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetStateMachineStates(query: $query, constraint: $constraint) {
      id
      ...AutomationStateMachineStateFields
    }
  }
  ${automationStateMachineStateFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindStateMachineStateByIdQuery,
  AutomationFindStateMachineStateByIdQueryVariables
> = gql`
  query AutomationFindStateMachineStateById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindStateMachineStateById(id: $id, constraint: $constraint) {
      id
      ...AutomationStateMachineStateFields
    }
  }
  ${automationStateMachineStateFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindStateMachineStateQuery,
  AutomationFindStateMachineStateQueryVariables
> = gql`
  query AutomationFindStateMachineState(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindStateMachineState(query: $query, constraint: $constraint) {
      id
      ...AutomationStateMachineStateFields
    }
  }
  ${automationStateMachineStateFields}
`;

export const createMutation: TypedDocumentNode<
  AutomationCreateStateMachineStateMutation,
  AutomationCreateStateMachineStateMutationVariables
> = gql`
  mutation AutomationCreateStateMachineState($payload: AutomationCreateStateMachineStateInput!) {
    automationCreateStateMachineState(payload: $payload) {
      ...AutomationStateMachineStateFields
    }
  }
  ${automationStateMachineStateFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateStateMachineStateByIdMutation,
  AutomationUpdateStateMachineStateByIdMutationVariables
> = gql`
  mutation AutomationUpdateStateMachineStateById(
    $payload: AutomationUpdateStateMachineStateByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateStateMachineStateById(payload: $payload, constraint: $constraint) {
      ...AutomationStateMachineStateFields
    }
  }
  ${automationStateMachineStateFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  AutomationDeleteStateMachineStateByIdMutation,
  AutomationDeleteStateMachineStateByIdMutationVariables
> = gql`
  mutation AutomationDeleteStateMachineStateById($id: ID!, $constraint: QueryStatementInput) {
    automationDeleteStateMachineStateById(id: $id, constraint: $constraint) {
      ...AutomationStateMachineStateFields
    }
  }
  ${automationStateMachineStateFields}
`;
