/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateStateMachineTransitionMutation,
  type ToolsCreateStateMachineTransitionMutationVariables,
  type ToolsDeleteStateMachineTransitionByIdMutation,
  type ToolsDeleteStateMachineTransitionByIdMutationVariables,
  type ToolsFindStateMachineTransitionByIdQuery,
  type ToolsFindStateMachineTransitionByIdQueryVariables,
  type ToolsFindStateMachineTransitionQuery,
  type ToolsFindStateMachineTransitionQueryVariables,
  type ToolsGetStateMachineTransitionsQuery,
  type ToolsGetStateMachineTransitionsQueryVariables,
  type ToolsPaginateStateMachineTransitionsQuery,
  type ToolsPaginateStateMachineTransitionsQueryVariables,
  type ToolsStateMachineTransitionFieldsFragment,
  type ToolsUpdateStateMachineTransitionByIdMutation,
  type ToolsUpdateStateMachineTransitionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsStateMachineTransitionFields: TypedDocumentNode<
  ToolsStateMachineTransitionFieldsFragment,
  unknown
> = gql`
  fragment ToolsStateMachineTransitionFields on ToolsStateMachineTransition {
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
      name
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
      name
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
  ToolsPaginateStateMachineTransitionsQuery,
  ToolsPaginateStateMachineTransitionsQueryVariables
> = gql`
  query ToolsPaginateStateMachineTransitions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateStateMachineTransitions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetStateMachineTransitionsQuery,
  ToolsGetStateMachineTransitionsQueryVariables
> = gql`
  query ToolsGetStateMachineTransitions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: toolsGetStateMachineTransitions(query: $query, constraint: $constraint) {
      id
      ...ToolsStateMachineTransitionFields
    }
  }
  ${toolsStateMachineTransitionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindStateMachineTransitionByIdQuery,
  ToolsFindStateMachineTransitionByIdQueryVariables
> = gql`
  query ToolsFindStateMachineTransitionById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindStateMachineTransitionById(id: $id, constraint: $constraint) {
      id
      ...ToolsStateMachineTransitionFields
    }
  }
  ${toolsStateMachineTransitionFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindStateMachineTransitionQuery,
  ToolsFindStateMachineTransitionQueryVariables
> = gql`
  query ToolsFindStateMachineTransition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: toolsFindStateMachineTransition(query: $query, constraint: $constraint) {
      id
      ...ToolsStateMachineTransitionFields
    }
  }
  ${toolsStateMachineTransitionFields}
`;

export const createMutation: TypedDocumentNode<
  ToolsCreateStateMachineTransitionMutation,
  ToolsCreateStateMachineTransitionMutationVariables
> = gql`
  mutation ToolsCreateStateMachineTransition($payload: ToolsCreateStateMachineTransitionInput!) {
    toolsCreateStateMachineTransition(payload: $payload) {
      ...ToolsStateMachineTransitionFields
    }
  }
  ${toolsStateMachineTransitionFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateStateMachineTransitionByIdMutation,
  ToolsUpdateStateMachineTransitionByIdMutationVariables
> = gql`
  mutation ToolsUpdateStateMachineTransitionById(
    $payload: ToolsUpdateStateMachineTransitionByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateStateMachineTransitionById(payload: $payload, constraint: $constraint) {
      ...ToolsStateMachineTransitionFields
    }
  }
  ${toolsStateMachineTransitionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteStateMachineTransitionByIdMutation,
  ToolsDeleteStateMachineTransitionByIdMutationVariables
> = gql`
  mutation ToolsDeleteStateMachineTransitionById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteStateMachineTransitionById(id: $id, constraint: $constraint) {
      ...ToolsStateMachineTransitionFields
    }
  }
  ${toolsStateMachineTransitionFields}
`;
