/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-entity.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  entityType
  label
  isActive
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ToolsPaginateCustomFieldEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateCustomFieldEntities(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ToolsGetCustomFieldEntities($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetCustomFieldEntities(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ToolsFindCustomFieldEntityById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldEntityById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ToolsFindCustomFieldEntity($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldEntity(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ToolsCreateCustomFieldEntity (
    $payload: ToolsCreateCustomFieldEntityInput!
  ) {
    toolsCreateCustomFieldEntity (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ToolsCreateCustomFieldEntities($payload: [ToolsCreateCustomFieldEntityInput]!) {
    toolsCreateCustomFieldEntities(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ToolsUpdateCustomFieldEntityById (
    $payload: ToolsUpdateCustomFieldEntityByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldEntityById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ToolsUpdateCustomFieldEntities (
    $payload: ToolsUpdateCustomFieldEntitiesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldEntities (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ToolsDeleteCustomFieldEntityById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldEntityById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ToolsDeleteCustomFieldEntities (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldEntities (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
