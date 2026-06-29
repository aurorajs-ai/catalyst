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
  query ToolsPaginateProcedures($query: QueryStatement, $constraint: QueryStatement) {
    pagination: toolsPaginateProcedures(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ToolsGetProcedures($query: QueryStatement, $constraint: QueryStatement) {
    objects: toolsGetProcedures(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ToolsFindProcedureById($id: ID, $constraint: QueryStatement) {
    object: toolsFindProcedureById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ToolsFindProcedure($query: QueryStatement, $constraint: QueryStatement) {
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
    $constraint: QueryStatement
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
    $query: QueryStatement
    $constraint: QueryStatement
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
    $constraint: QueryStatement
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
    $query: QueryStatement
    $constraint: QueryStatement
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
    $constraint: QueryStatement
  ) {
    toolsUpScriptProcedure(payload: $payload, constraint: $constraint)
  }
`;

export const downScriptProcedureMutation = gql`
  mutation ToolsDownScriptProcedure(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatement
  ) {
    toolsDownScriptProcedure(payload: $payload, constraint: $constraint)
  }
`;

export const checkScriptProcedureMutation = gql`
  mutation ToolsCheckScriptProcedure(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatement
  ) {
    toolsCheckScriptProcedure(payload: $payload, constraint: $constraint)
  }
`;

export const runScriptsProcedureMutation = gql`
  mutation ToolsRunScriptsProcedure(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatement
  ) {
    toolsRunScriptsProcedure(payload: $payload, constraint: $constraint)
  }
`;
