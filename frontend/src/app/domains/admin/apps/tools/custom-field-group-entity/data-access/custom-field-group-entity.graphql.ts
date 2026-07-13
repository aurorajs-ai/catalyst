/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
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
  entityType
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ToolsPaginateCustomFieldGroupEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateCustomFieldGroupEntities(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ToolsGetCustomFieldGroupEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: toolsGetCustomFieldGroupEntities(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ToolsFindCustomFieldGroupEntityById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldGroupEntityById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ToolsFindCustomFieldGroupEntity(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: toolsFindCustomFieldGroupEntity(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ToolsCreateCustomFieldGroupEntity (
    $payload: ToolsCreateCustomFieldGroupEntityInput!
  ) {
    toolsCreateCustomFieldGroupEntity (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ToolsCreateCustomFieldGroupEntities(
    $payload: [ToolsCreateCustomFieldGroupEntityInput]!
  ) {
    toolsCreateCustomFieldGroupEntities(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ToolsUpdateCustomFieldGroupEntityById (
    $payload: ToolsUpdateCustomFieldGroupEntityByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldGroupEntityById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ToolsUpdateCustomFieldGroupEntities (
    $payload: ToolsUpdateCustomFieldGroupEntitiesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldGroupEntities (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ToolsDeleteCustomFieldGroupEntityById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldGroupEntityById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ToolsDeleteCustomFieldGroupEntities (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldGroupEntities (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
