/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  code
  labelI18n
  sort
  icon
  entityTypes
  createdAt
  updatedAt
  translatedLocales
`;

// default methods
export const paginationQuery = gql`
  query ToolsPaginateCustomFieldGroups(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateCustomFieldGroups(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ToolsGetCustomFieldGroups($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetCustomFieldGroups(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ToolsFindCustomFieldGroupById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldGroupById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ToolsFindCustomFieldGroup($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldGroup(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ToolsCreateCustomFieldGroup (
    $payload: ToolsCreateCustomFieldGroupInput!
  ) {
    toolsCreateCustomFieldGroup (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ToolsCreateCustomFieldGroups($payload: [ToolsCreateCustomFieldGroupInput]!) {
    toolsCreateCustomFieldGroups(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ToolsUpdateCustomFieldGroupById (
    $payload: ToolsUpdateCustomFieldGroupByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldGroupById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ToolsUpdateCustomFieldGroups (
    $payload: ToolsUpdateCustomFieldGroupsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldGroups (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ToolsDeleteCustomFieldGroupById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldGroupById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ToolsDeleteCustomFieldGroups (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldGroups (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
