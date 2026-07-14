/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  name
  createdAt
  updatedAt
  customFieldValues {
    id
    rowId
    tagId
    definitionId
    valueText
    valueNumber
    valueDate
    valueBoolean
    valueOptionId
    valueOptionIds
  }
`;

// default methods
export const paginationQuery = gql`
  query IamPaginateTags($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateTags(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query IamGetTags($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetTags(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query IamFindTagById($id: ID, $constraint: QueryStatementInput) {
    object: iamFindTagById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query IamFindTag($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindTag(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation IamCreateTag (
    $payload: IamCreateTagInput!
  ) {
    iamCreateTag (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation IamCreateTags($payload: [IamCreateTagInput]!) {
    iamCreateTags(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation IamUpdateTagById (
    $payload: IamUpdateTagByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateTagById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation IamUpdateTags (
    $payload: IamUpdateTagsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateTags (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation IamDeleteTagById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    iamDeleteTagById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation IamDeleteTags (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamDeleteTags (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// #region customizations — custom-field capture form wiring (custom-field capture form pilot)
// additionalApi (iam/tag/submit-custom-field-values) — mirrors the backend
// resolver `iamSubmitCustomFieldValuesTag(payload: IamSubmitCustomFieldValuesTagInput!): Boolean!`.
export const submitCustomFieldValuesMutation = gql`
  mutation IamSubmitCustomFieldValuesTag($payload: IamSubmitCustomFieldValuesTagInput!) {
    iamSubmitCustomFieldValuesTag(payload: $payload)
  }
`;
// #endregion
