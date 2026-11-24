/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsDeleteMigrationByIdMutation,
  type ToolsDeleteMigrationByIdMutationVariables,
  type ToolsDeleteMigrationsMutation,
  type ToolsDeleteMigrationsMutationVariables,
  type ToolsDownScriptMigrationMutation,
  type ToolsDownScriptMigrationMutationVariables,
  type ToolsFindMigrationByIdQuery,
  type ToolsFindMigrationByIdQueryVariables,
  type ToolsFindMigrationQuery,
  type ToolsFindMigrationQueryVariables,
  type ToolsGetMigrationsQuery,
  type ToolsGetMigrationsQueryVariables,
  type ToolsMigrationFieldsFragment,
  type ToolsPaginateMigrationsQuery,
  type ToolsPaginateMigrationsQueryVariables,
  type ToolsRunScriptsMigrationMutation,
  type ToolsRunScriptsMigrationMutationVariables,
  type ToolsUpdateMigrationByIdMutation,
  type ToolsUpdateMigrationByIdMutationVariables,
  type ToolsUpdateMigrationsMutation,
  type ToolsUpdateMigrationsMutationVariables,
  type ToolsUpScriptMigrationMutation,
  type ToolsUpScriptMigrationMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsMigrationFields: TypedDocumentNode<ToolsMigrationFieldsFragment, unknown> = gql`
  fragment ToolsMigrationFields on ToolsMigration {
    rowId
    name
    isActive
    isExecuted
    upScript
    downScript
    executionOrder
    executedAt
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateMigrationsQuery,
  ToolsPaginateMigrationsQueryVariables
> = gql`
  query ToolsPaginateMigrations($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: toolsPaginateMigrations(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetMigrationsQuery,
  ToolsGetMigrationsQueryVariables
> = gql`
  query ToolsGetMigrations($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetMigrations(query: $query, constraint: $constraint) {
      id
      ...ToolsMigrationFields
    }
  }
  ${toolsMigrationFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindMigrationByIdQuery,
  ToolsFindMigrationByIdQueryVariables
> = gql`
  query ToolsFindMigrationById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindMigrationById(id: $id, constraint: $constraint) {
      id
      ...ToolsMigrationFields
    }
  }
  ${toolsMigrationFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindMigrationQuery,
  ToolsFindMigrationQueryVariables
> = gql`
  query ToolsFindMigration($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindMigration(query: $query, constraint: $constraint) {
      id
      ...ToolsMigrationFields
    }
  }
  ${toolsMigrationFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateMigrationByIdMutation,
  ToolsUpdateMigrationByIdMutationVariables
> = gql`
  mutation ToolsUpdateMigrationById(
    $payload: ToolsUpdateMigrationByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateMigrationById(payload: $payload, constraint: $constraint) {
      ...ToolsMigrationFields
    }
  }
  ${toolsMigrationFields}
`;

export const updateMutation: TypedDocumentNode<
  ToolsUpdateMigrationsMutation,
  ToolsUpdateMigrationsMutationVariables
> = gql`
  mutation ToolsUpdateMigrations(
    $payload: ToolsUpdateMigrationsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateMigrations(payload: $payload, query: $query, constraint: $constraint) {
      ...ToolsMigrationFields
    }
  }
  ${toolsMigrationFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteMigrationByIdMutation,
  ToolsDeleteMigrationByIdMutationVariables
> = gql`
  mutation ToolsDeleteMigrationById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteMigrationById(id: $id, constraint: $constraint) {
      ...ToolsMigrationFields
    }
  }
  ${toolsMigrationFields}
`;

export const deleteMutation: TypedDocumentNode<
  ToolsDeleteMigrationsMutation,
  ToolsDeleteMigrationsMutationVariables
> = gql`
  mutation ToolsDeleteMigrations($query: QueryStatementInput, $constraint: QueryStatementInput) {
    toolsDeleteMigrations(query: $query, constraint: $constraint) {
      ...ToolsMigrationFields
    }
  }
  ${toolsMigrationFields}
`;
// Mutation additionalApis
export const upScriptMigrationMutation: TypedDocumentNode<
  ToolsUpScriptMigrationMutation,
  ToolsUpScriptMigrationMutationVariables
> = gql`
  mutation ToolsUpScriptMigration(
    $payload: ToolsUpdateMigrationByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpScriptMigration(payload: $payload, constraint: $constraint)
  }
`;
export const downScriptMigrationMutation: TypedDocumentNode<
  ToolsDownScriptMigrationMutation,
  ToolsDownScriptMigrationMutationVariables
> = gql`
  mutation ToolsDownScriptMigration(
    $payload: ToolsUpdateMigrationByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsDownScriptMigration(payload: $payload, constraint: $constraint)
  }
`;
export const runScriptsMigrationMutation: TypedDocumentNode<
  ToolsRunScriptsMigrationMutation,
  ToolsRunScriptsMigrationMutationVariables
> = gql`
  mutation ToolsRunScriptsMigration(
    $payload: ToolsUpdateMigrationByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsRunScriptsMigration(payload: $payload, constraint: $constraint)
  }
`;
