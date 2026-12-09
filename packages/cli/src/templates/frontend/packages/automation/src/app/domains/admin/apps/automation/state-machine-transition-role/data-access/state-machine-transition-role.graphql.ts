/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationCreateStateMachineTransitionRoleMutation,
  type AutomationCreateStateMachineTransitionRoleMutationVariables,
  type AutomationCreateStateMachineTransitionRolesMutation,
  type AutomationCreateStateMachineTransitionRolesMutationVariables,
  type AutomationDeleteStateMachineTransitionRoleByIdMutation,
  type AutomationDeleteStateMachineTransitionRoleByIdMutationVariables,
  type AutomationDeleteStateMachineTransitionRolesMutation,
  type AutomationDeleteStateMachineTransitionRolesMutationVariables,
  type AutomationFindStateMachineTransitionRoleByIdQuery,
  type AutomationFindStateMachineTransitionRoleByIdQueryVariables,
  type AutomationFindStateMachineTransitionRoleQuery,
  type AutomationFindStateMachineTransitionRoleQueryVariables,
  type AutomationGetStateMachineTransitionRolesQuery,
  type AutomationGetStateMachineTransitionRolesQueryVariables,
  type AutomationPaginateStateMachineTransitionRolesQuery,
  type AutomationPaginateStateMachineTransitionRolesQueryVariables,
  type AutomationStateMachineTransitionRoleFieldsFragment,
  type AutomationUpdateStateMachineTransitionRoleByIdMutation,
  type AutomationUpdateStateMachineTransitionRoleByIdMutationVariables,
  type AutomationUpdateStateMachineTransitionRolesMutation,
  type AutomationUpdateStateMachineTransitionRolesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationStateMachineTransitionRoleFields: TypedDocumentNode<
  AutomationStateMachineTransitionRoleFieldsFragment,
  unknown
> = gql`
  fragment AutomationStateMachineTransitionRoleFields on AutomationStateMachineTransitionRole {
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
  AutomationPaginateStateMachineTransitionRolesQuery,
  AutomationPaginateStateMachineTransitionRolesQueryVariables
> = gql`
  query AutomationPaginateStateMachineTransitionRoles(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateStateMachineTransitionRoles(
      query: $query
      constraint: $constraint
    ) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetStateMachineTransitionRolesQuery,
  AutomationGetStateMachineTransitionRolesQueryVariables
> = gql`
  query AutomationGetStateMachineTransitionRoles(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetStateMachineTransitionRoles(query: $query, constraint: $constraint) {
      stateMachineTransitionId
      roleId
      ...AutomationStateMachineTransitionRoleFields
    }
  }
  ${automationStateMachineTransitionRoleFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindStateMachineTransitionRoleByIdQuery,
  AutomationFindStateMachineTransitionRoleByIdQueryVariables
> = gql`
  query AutomationFindStateMachineTransitionRoleById(
    $stateMachineTransitionId: ID
    $roleId: ID
    $constraint: QueryStatementInput
  ) {
    object: automationFindStateMachineTransitionRoleById(
      stateMachineTransitionId: $stateMachineTransitionId
      roleId: $roleId
      constraint: $constraint
    ) {
      stateMachineTransitionId
      roleId
      ...AutomationStateMachineTransitionRoleFields
    }
  }
  ${automationStateMachineTransitionRoleFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindStateMachineTransitionRoleQuery,
  AutomationFindStateMachineTransitionRoleQueryVariables
> = gql`
  query AutomationFindStateMachineTransitionRole(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindStateMachineTransitionRole(query: $query, constraint: $constraint) {
      stateMachineTransitionId
      roleId
      ...AutomationStateMachineTransitionRoleFields
    }
  }
  ${automationStateMachineTransitionRoleFields}
`;

export const createMutation: TypedDocumentNode<
  AutomationCreateStateMachineTransitionRoleMutation,
  AutomationCreateStateMachineTransitionRoleMutationVariables
> = gql`
  mutation AutomationCreateStateMachineTransitionRole(
    $payload: AutomationCreateStateMachineTransitionRoleInput!
  ) {
    automationCreateStateMachineTransitionRole(payload: $payload) {
      ...AutomationStateMachineTransitionRoleFields
    }
  }
  ${automationStateMachineTransitionRoleFields}
`;

export const insertMutation: TypedDocumentNode<
  AutomationCreateStateMachineTransitionRolesMutation,
  AutomationCreateStateMachineTransitionRolesMutationVariables
> = gql`
  mutation AutomationCreateStateMachineTransitionRoles(
    $payload: [AutomationCreateStateMachineTransitionRoleInput]!
  ) {
    automationCreateStateMachineTransitionRoles(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateStateMachineTransitionRoleByIdMutation,
  AutomationUpdateStateMachineTransitionRoleByIdMutationVariables
> = gql`
  mutation AutomationUpdateStateMachineTransitionRoleById(
    $payload: AutomationUpdateStateMachineTransitionRoleByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateStateMachineTransitionRoleById(payload: $payload, constraint: $constraint) {
      ...AutomationStateMachineTransitionRoleFields
    }
  }
  ${automationStateMachineTransitionRoleFields}
`;

export const updateMutation: TypedDocumentNode<
  AutomationUpdateStateMachineTransitionRolesMutation,
  AutomationUpdateStateMachineTransitionRolesMutationVariables
> = gql`
  mutation AutomationUpdateStateMachineTransitionRoles(
    $payload: AutomationUpdateStateMachineTransitionRolesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    automationUpdateStateMachineTransitionRoles(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...AutomationStateMachineTransitionRoleFields
    }
  }
  ${automationStateMachineTransitionRoleFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  AutomationDeleteStateMachineTransitionRoleByIdMutation,
  AutomationDeleteStateMachineTransitionRoleByIdMutationVariables
> = gql`
  mutation AutomationDeleteStateMachineTransitionRoleById(
    $stateMachineTransitionId: ID!
    $roleId: ID!
    $constraint: QueryStatementInput
  ) {
    automationDeleteStateMachineTransitionRoleById(
      stateMachineTransitionId: $stateMachineTransitionId
      roleId: $roleId
      constraint: $constraint
    ) {
      ...AutomationStateMachineTransitionRoleFields
    }
  }
  ${automationStateMachineTransitionRoleFields}
`;

export const deleteMutation: TypedDocumentNode<
  AutomationDeleteStateMachineTransitionRolesMutation,
  AutomationDeleteStateMachineTransitionRolesMutationVariables
> = gql`
  mutation AutomationDeleteStateMachineTransitionRoles(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    automationDeleteStateMachineTransitionRoles(query: $query, constraint: $constraint) {
      ...AutomationStateMachineTransitionRoleFields
    }
  }
  ${automationStateMachineTransitionRoleFields}
`;
