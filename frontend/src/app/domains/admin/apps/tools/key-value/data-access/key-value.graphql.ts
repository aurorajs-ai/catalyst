/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  key
  type
  value
  isCached
  isActive
  description
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ToolsPaginateKeyValues($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: toolsPaginateKeyValues(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ToolsGetKeyValues($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetKeyValues(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ToolsFindKeyValueById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindKeyValueById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ToolsFindKeyValue($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindKeyValue(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ToolsCreateKeyValue (
    $payload: ToolsCreateKeyValueInput!
  ) {
    toolsCreateKeyValue (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ToolsCreateKeyValues($payload: [ToolsCreateKeyValueInput]!) {
    toolsCreateKeyValues(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ToolsUpdateKeyValueById (
    $payload: ToolsUpdateKeyValueByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateKeyValueById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ToolsUpdateKeyValues (
    $payload: ToolsUpdateKeyValuesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateKeyValues (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ToolsDeleteKeyValueById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    toolsDeleteKeyValueById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ToolsDeleteKeyValues (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteKeyValues (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
