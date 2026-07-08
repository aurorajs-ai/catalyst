/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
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
`;

// default methods
export const paginationQuery = gql`
  query ToolsPaginateMigrations($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: toolsPaginateMigrations(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ToolsGetMigrations($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetMigrations(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ToolsFindMigrationById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindMigrationById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ToolsFindMigration($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindMigration(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ToolsCreateMigration (
    $payload: ToolsCreateMigrationInput!
  ) {
    toolsCreateMigration (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ToolsCreateMigrations($payload: [ToolsCreateMigrationInput]!) {
    toolsCreateMigrations(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ToolsUpdateMigrationById (
    $payload: ToolsUpdateMigrationByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateMigrationById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ToolsUpdateMigrations (
    $payload: ToolsUpdateMigrationsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateMigrations (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ToolsDeleteMigrationById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    toolsDeleteMigrationById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ToolsDeleteMigrations (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteMigrations (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Mutation additionalApis
export const upScriptMigrationMutation = gql`
  mutation ToolsUpScriptMigration(
    $payload: ToolsUpdateMigrationByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpScriptMigration(payload: $payload, constraint: $constraint)
  }
`;

export const downScriptMigrationMutation = gql`
  mutation ToolsDownScriptMigration(
    $payload: ToolsUpdateMigrationByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsDownScriptMigration(payload: $payload, constraint: $constraint)
  }
`;

export const runScriptsMigrationMutation = gql`
  mutation ToolsRunScriptsMigration(
    $payload: ToolsUpdateMigrationByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsRunScriptsMigration(payload: $payload, constraint: $constraint)
  }
`;
