/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  definitionId
  definition {
    id
    rowId
    key
    labelI18N
    searchText
    translatedLocales
    type
    scale
    required
    searchable
    filterable
  }
  code
  labelI18N
  searchText
  translatedLocales
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ToolsPaginateCustomFieldOptions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateCustomFieldOptions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ToolsGetCustomFieldOptions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetCustomFieldOptions(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ToolsFindCustomFieldOptionById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldOptionById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ToolsFindCustomFieldOption($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldOption(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ToolsCreateCustomFieldOption (
    $payload: ToolsCreateCustomFieldOptionInput!
  ) {
    toolsCreateCustomFieldOption (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ToolsCreateCustomFieldOptions($payload: [ToolsCreateCustomFieldOptionInput]!) {
    toolsCreateCustomFieldOptions(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ToolsUpdateCustomFieldOptionById (
    $payload: ToolsUpdateCustomFieldOptionByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldOptionById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ToolsUpdateCustomFieldOptions (
    $payload: ToolsUpdateCustomFieldOptionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldOptions (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ToolsDeleteCustomFieldOptionById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldOptionById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ToolsDeleteCustomFieldOptions (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldOptions (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
