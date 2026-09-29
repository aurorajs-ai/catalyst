/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateStateMachineTransitionRoleMutation,
  type ToolsCreateStateMachineTransitionRoleMutationVariables,
  type ToolsCreateStateMachineTransitionRolesMutation,
  type ToolsCreateStateMachineTransitionRolesMutationVariables,
  type ToolsDeleteStateMachineTransitionRoleByIdMutation,
  type ToolsDeleteStateMachineTransitionRoleByIdMutationVariables,
  type ToolsDeleteStateMachineTransitionRolesMutation,
  type ToolsDeleteStateMachineTransitionRolesMutationVariables,
  type ToolsFindStateMachineTransitionRoleByIdQuery,
  type ToolsFindStateMachineTransitionRoleByIdQueryVariables,
  type ToolsFindStateMachineTransitionRoleQuery,
  type ToolsFindStateMachineTransitionRoleQueryVariables,
  type ToolsGetStateMachineTransitionRolesQuery,
  type ToolsGetStateMachineTransitionRolesQueryVariables,
  type ToolsPaginateStateMachineTransitionRolesQuery,
  type ToolsPaginateStateMachineTransitionRolesQueryVariables,
  type ToolsStateMachineTransitionRoleFieldsFragment,
  type ToolsUpdateStateMachineTransitionRoleByIdMutation,
  type ToolsUpdateStateMachineTransitionRoleByIdMutationVariables,
  type ToolsUpdateStateMachineTransitionRolesMutation,
  type ToolsUpdateStateMachineTransitionRolesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsStateMachineTransitionRoleFields: TypedDocumentNode<
  ToolsStateMachineTransitionRoleFieldsFragment,
  unknown
> = gql`
  fragment ToolsStateMachineTransitionRoleFields on ToolsStateMachineTransitionRole {
    stateMachineTransition {
      id
      rowId
      isAutomatic
    }
    role {
      id
      rowId
      name
      code
      defaultRedirection
      hasHiddenVerticalNavigation
      isMaster
    }
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateStateMachineTransitionRolesQuery,
  ToolsPaginateStateMachineTransitionRolesQueryVariables
> = gql`
  query ToolsPaginateStateMachineTransitionRoles(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateStateMachineTransitionRoles(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetStateMachineTransitionRolesQuery,
  ToolsGetStateMachineTransitionRolesQueryVariables
> = gql`
  query ToolsGetStateMachineTransitionRoles(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: toolsGetStateMachineTransitionRoles(query: $query, constraint: $constraint) {
      stateMachineTransitionId
      roleId
      ...ToolsStateMachineTransitionRoleFields
    }
  }
  ${toolsStateMachineTransitionRoleFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindStateMachineTransitionRoleByIdQuery,
  ToolsFindStateMachineTransitionRoleByIdQueryVariables
> = gql`
  query ToolsFindStateMachineTransitionRoleById(
    $stateMachineTransitionId: ID
    $roleId: ID
    $constraint: QueryStatementInput
  ) {
    object: toolsFindStateMachineTransitionRoleById(
      stateMachineTransitionId: $stateMachineTransitionId
      roleId: $roleId
      constraint: $constraint
    ) {
      stateMachineTransitionId
      roleId
      ...ToolsStateMachineTransitionRoleFields
    }
  }
  ${toolsStateMachineTransitionRoleFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindStateMachineTransitionRoleQuery,
  ToolsFindStateMachineTransitionRoleQueryVariables
> = gql`
  query ToolsFindStateMachineTransitionRole(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: toolsFindStateMachineTransitionRole(query: $query, constraint: $constraint) {
      stateMachineTransitionId
      roleId
      ...ToolsStateMachineTransitionRoleFields
    }
  }
  ${toolsStateMachineTransitionRoleFields}
`;

export const createMutation: TypedDocumentNode<
  ToolsCreateStateMachineTransitionRoleMutation,
  ToolsCreateStateMachineTransitionRoleMutationVariables
> = gql`
  mutation ToolsCreateStateMachineTransitionRole(
    $payload: ToolsCreateStateMachineTransitionRoleInput!
  ) {
    toolsCreateStateMachineTransitionRole(payload: $payload) {
      ...ToolsStateMachineTransitionRoleFields
    }
  }
  ${toolsStateMachineTransitionRoleFields}
`;

export const insertMutation: TypedDocumentNode<
  ToolsCreateStateMachineTransitionRolesMutation,
  ToolsCreateStateMachineTransitionRolesMutationVariables
> = gql`
  mutation ToolsCreateStateMachineTransitionRoles(
    $payload: [ToolsCreateStateMachineTransitionRoleInput]!
  ) {
    toolsCreateStateMachineTransitionRoles(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateStateMachineTransitionRoleByIdMutation,
  ToolsUpdateStateMachineTransitionRoleByIdMutationVariables
> = gql`
  mutation ToolsUpdateStateMachineTransitionRoleById(
    $payload: ToolsUpdateStateMachineTransitionRoleByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateStateMachineTransitionRoleById(payload: $payload, constraint: $constraint) {
      ...ToolsStateMachineTransitionRoleFields
    }
  }
  ${toolsStateMachineTransitionRoleFields}
`;

export const updateMutation: TypedDocumentNode<
  ToolsUpdateStateMachineTransitionRolesMutation,
  ToolsUpdateStateMachineTransitionRolesMutationVariables
> = gql`
  mutation ToolsUpdateStateMachineTransitionRoles(
    $payload: ToolsUpdateStateMachineTransitionRolesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateStateMachineTransitionRoles(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...ToolsStateMachineTransitionRoleFields
    }
  }
  ${toolsStateMachineTransitionRoleFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteStateMachineTransitionRoleByIdMutation,
  ToolsDeleteStateMachineTransitionRoleByIdMutationVariables
> = gql`
  mutation ToolsDeleteStateMachineTransitionRoleById(
    $stateMachineTransitionId: ID!
    $roleId: ID!
    $constraint: QueryStatementInput
  ) {
    toolsDeleteStateMachineTransitionRoleById(
      stateMachineTransitionId: $stateMachineTransitionId
      roleId: $roleId
      constraint: $constraint
    ) {
      ...ToolsStateMachineTransitionRoleFields
    }
  }
  ${toolsStateMachineTransitionRoleFields}
`;

export const deleteMutation: TypedDocumentNode<
  ToolsDeleteStateMachineTransitionRolesMutation,
  ToolsDeleteStateMachineTransitionRolesMutationVariables
> = gql`
  mutation ToolsDeleteStateMachineTransitionRoles(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteStateMachineTransitionRoles(query: $query, constraint: $constraint) {
      ...ToolsStateMachineTransitionRoleFields
    }
  }
  ${toolsStateMachineTransitionRoleFields}
`;
