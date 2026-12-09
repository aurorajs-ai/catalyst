/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationCreateStateMachineTransitionMutation,
  type AutomationCreateStateMachineTransitionMutationVariables,
  type AutomationDeleteStateMachineTransitionByIdMutation,
  type AutomationDeleteStateMachineTransitionByIdMutationVariables,
  type AutomationFindStateMachineTransitionByIdQuery,
  type AutomationFindStateMachineTransitionByIdQueryVariables,
  type AutomationFindStateMachineTransitionQuery,
  type AutomationFindStateMachineTransitionQueryVariables,
  type AutomationGetStateMachineTransitionsQuery,
  type AutomationGetStateMachineTransitionsQueryVariables,
  type AutomationPaginateStateMachineTransitionsQuery,
  type AutomationPaginateStateMachineTransitionsQueryVariables,
  type AutomationStateMachineTransitionFieldsFragment,
  type AutomationUpdateStateMachineTransitionByIdMutation,
  type AutomationUpdateStateMachineTransitionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationStateMachineTransitionFields: TypedDocumentNode<
  AutomationStateMachineTransitionFieldsFragment,
  unknown
> = gql`
  fragment AutomationStateMachineTransitionFields on AutomationStateMachineTransition {
    rowId
    machineId
    machine {
      id
      rowId
      entityType
      label
    }
    fromStateId
    fromState {
      id
      rowId
      code
      nameI18n
      translatedLocales
      color
      isInitial
      isMinimum
      sort
    }
    toStateId
    toState {
      id
      rowId
      code
      nameI18n
      translatedLocales
      color
      isInitial
      isMinimum
      sort
    }
    isAutomatic
    roles {
      id
      rowId
      name
      code
      defaultRedirection
      hasHiddenVerticalNavigation
      isMaster
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateStateMachineTransitionsQuery,
  AutomationPaginateStateMachineTransitionsQueryVariables
> = gql`
  query AutomationPaginateStateMachineTransitions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateStateMachineTransitions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetStateMachineTransitionsQuery,
  AutomationGetStateMachineTransitionsQueryVariables
> = gql`
  query AutomationGetStateMachineTransitions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetStateMachineTransitions(query: $query, constraint: $constraint) {
      id
      ...AutomationStateMachineTransitionFields
    }
  }
  ${automationStateMachineTransitionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindStateMachineTransitionByIdQuery,
  AutomationFindStateMachineTransitionByIdQueryVariables
> = gql`
  query AutomationFindStateMachineTransitionById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindStateMachineTransitionById(id: $id, constraint: $constraint) {
      id
      ...AutomationStateMachineTransitionFields
    }
  }
  ${automationStateMachineTransitionFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindStateMachineTransitionQuery,
  AutomationFindStateMachineTransitionQueryVariables
> = gql`
  query AutomationFindStateMachineTransition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindStateMachineTransition(query: $query, constraint: $constraint) {
      id
      ...AutomationStateMachineTransitionFields
    }
  }
  ${automationStateMachineTransitionFields}
`;

export const createMutation: TypedDocumentNode<
  AutomationCreateStateMachineTransitionMutation,
  AutomationCreateStateMachineTransitionMutationVariables
> = gql`
  mutation AutomationCreateStateMachineTransition(
    $payload: AutomationCreateStateMachineTransitionInput!
  ) {
    automationCreateStateMachineTransition(payload: $payload) {
      ...AutomationStateMachineTransitionFields
    }
  }
  ${automationStateMachineTransitionFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateStateMachineTransitionByIdMutation,
  AutomationUpdateStateMachineTransitionByIdMutationVariables
> = gql`
  mutation AutomationUpdateStateMachineTransitionById(
    $payload: AutomationUpdateStateMachineTransitionByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateStateMachineTransitionById(payload: $payload, constraint: $constraint) {
      ...AutomationStateMachineTransitionFields
    }
  }
  ${automationStateMachineTransitionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  AutomationDeleteStateMachineTransitionByIdMutation,
  AutomationDeleteStateMachineTransitionByIdMutationVariables
> = gql`
  mutation AutomationDeleteStateMachineTransitionById($id: ID!, $constraint: QueryStatementInput) {
    automationDeleteStateMachineTransitionById(id: $id, constraint: $constraint) {
      ...AutomationStateMachineTransitionFields
    }
  }
  ${automationStateMachineTransitionFields}
`;
