/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateStateMachineStateMutation,
  type ToolsCreateStateMachineStateMutationVariables,
  type ToolsDeleteStateMachineStateByIdMutation,
  type ToolsDeleteStateMachineStateByIdMutationVariables,
  type ToolsFindStateMachineStateByIdQuery,
  type ToolsFindStateMachineStateByIdQueryVariables,
  type ToolsFindStateMachineStateQuery,
  type ToolsFindStateMachineStateQueryVariables,
  type ToolsGetStateMachineStatesQuery,
  type ToolsGetStateMachineStatesQueryVariables,
  type ToolsPaginateStateMachineStatesQuery,
  type ToolsPaginateStateMachineStatesQueryVariables,
  type ToolsStateMachineStateFieldsFragment,
  type ToolsUpdateStateMachineStateByIdMutation,
  type ToolsUpdateStateMachineStateByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsStateMachineStateFields: TypedDocumentNode<
  ToolsStateMachineStateFieldsFragment,
  unknown
> = gql`
  fragment ToolsStateMachineStateFields on ToolsStateMachineState {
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
    name
    color
    isInitial
    isMinimum
    sort
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateStateMachineStatesQuery,
  ToolsPaginateStateMachineStatesQueryVariables
> = gql`
  query ToolsPaginateStateMachineStates(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateStateMachineStates(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetStateMachineStatesQuery,
  ToolsGetStateMachineStatesQueryVariables
> = gql`
  query ToolsGetStateMachineStates($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetStateMachineStates(query: $query, constraint: $constraint) {
      id
      ...ToolsStateMachineStateFields
    }
  }
  ${toolsStateMachineStateFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindStateMachineStateByIdQuery,
  ToolsFindStateMachineStateByIdQueryVariables
> = gql`
  query ToolsFindStateMachineStateById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindStateMachineStateById(id: $id, constraint: $constraint) {
      id
      ...ToolsStateMachineStateFields
    }
  }
  ${toolsStateMachineStateFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindStateMachineStateQuery,
  ToolsFindStateMachineStateQueryVariables
> = gql`
  query ToolsFindStateMachineState($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindStateMachineState(query: $query, constraint: $constraint) {
      id
      ...ToolsStateMachineStateFields
    }
  }
  ${toolsStateMachineStateFields}
`;

export const createMutation: TypedDocumentNode<
  ToolsCreateStateMachineStateMutation,
  ToolsCreateStateMachineStateMutationVariables
> = gql`
  mutation ToolsCreateStateMachineState($payload: ToolsCreateStateMachineStateInput!) {
    toolsCreateStateMachineState(payload: $payload) {
      ...ToolsStateMachineStateFields
    }
  }
  ${toolsStateMachineStateFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateStateMachineStateByIdMutation,
  ToolsUpdateStateMachineStateByIdMutationVariables
> = gql`
  mutation ToolsUpdateStateMachineStateById(
    $payload: ToolsUpdateStateMachineStateByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateStateMachineStateById(payload: $payload, constraint: $constraint) {
      ...ToolsStateMachineStateFields
    }
  }
  ${toolsStateMachineStateFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteStateMachineStateByIdMutation,
  ToolsDeleteStateMachineStateByIdMutationVariables
> = gql`
  mutation ToolsDeleteStateMachineStateById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteStateMachineStateById(id: $id, constraint: $constraint) {
      ...ToolsStateMachineStateFields
    }
  }
  ${toolsStateMachineStateFields}
`;
