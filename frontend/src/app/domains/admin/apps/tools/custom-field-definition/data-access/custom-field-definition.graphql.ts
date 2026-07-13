/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  key
  groupId
  group {
    id
    rowId
    code
    labelI18N
    searchText
    translatedLocales
    sort
    icon
  }
  labelI18N
  searchText
  translatedLocales
  type
  scale
  required
  searchable
  filterable
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ToolsPaginateCustomFieldDefinitions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateCustomFieldDefinitions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ToolsGetCustomFieldDefinitions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: toolsGetCustomFieldDefinitions(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ToolsFindCustomFieldDefinitionById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldDefinitionById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ToolsFindCustomFieldDefinition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: toolsFindCustomFieldDefinition(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ToolsCreateCustomFieldDefinition (
    $payload: ToolsCreateCustomFieldDefinitionInput!
  ) {
    toolsCreateCustomFieldDefinition (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ToolsCreateCustomFieldDefinitions($payload: [ToolsCreateCustomFieldDefinitionInput]!) {
    toolsCreateCustomFieldDefinitions(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ToolsUpdateCustomFieldDefinitionById (
    $payload: ToolsUpdateCustomFieldDefinitionByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldDefinitionById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ToolsUpdateCustomFieldDefinitions (
    $payload: ToolsUpdateCustomFieldDefinitionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldDefinitions (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ToolsDeleteCustomFieldDefinitionById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldDefinitionById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ToolsDeleteCustomFieldDefinitions (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldDefinitions (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
