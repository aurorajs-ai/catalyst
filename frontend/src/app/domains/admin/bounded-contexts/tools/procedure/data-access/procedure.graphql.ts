/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  name
  type
  version
  isActive
  isExecuted
  isUpdated
  upScript
  downScript
  sort
  hash
  executedAt
  checkedAt
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ToolsPaginateProcedures($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: toolsPaginateProcedures(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ToolsGetProcedures($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetProcedures(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ToolsFindProcedureById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindProcedureById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ToolsFindProcedure($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindProcedure(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ToolsCreateProcedure (
    $payload: ToolsCreateProcedureInput!
  ) {
    toolsCreateProcedure (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ToolsCreateProcedures($payload: [ToolsCreateProcedureInput]!) {
    toolsCreateProcedures(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ToolsUpdateProcedureById (
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateProcedureById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ToolsUpdateProcedures (
    $payload: ToolsUpdateProceduresInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateProcedures (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ToolsDeleteProcedureById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    toolsDeleteProcedureById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ToolsDeleteProcedures (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteProcedures (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Mutation additionalApis
export const upScriptProcedureMutation = gql`
  mutation ToolsUpScriptProcedure(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpScriptProcedure(payload: $payload, constraint: $constraint)
  }
`;

export const downScriptProcedureMutation = gql`
  mutation ToolsDownScriptProcedure(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsDownScriptProcedure(payload: $payload, constraint: $constraint)
  }
`;

export const checkScriptProcedureMutation = gql`
  mutation ToolsCheckScriptProcedure(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsCheckScriptProcedure(payload: $payload, constraint: $constraint)
  }
`;

export const runScriptsProcedureMutation = gql`
  mutation ToolsRunScriptsProcedure(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsRunScriptsProcedure(payload: $payload, constraint: $constraint)
  }
`;
