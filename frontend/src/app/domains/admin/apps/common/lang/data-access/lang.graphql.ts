/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  name
  image
  iso6392
  iso6393
  ietf
  customCode
  dir
  sort
  isActive
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query CommonPaginateLangs($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: commonPaginateLangs(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query CommonGetLangs($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: commonGetLangs(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query CommonFindLangById($id: ID, $constraint: QueryStatementInput) {
    object: commonFindLangById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query CommonFindLang($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: commonFindLang(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation CommonCreateLang (
    $payload: CommonCreateLangInput!
  ) {
    commonCreateLang (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation CommonCreateLangs($payload: [CommonCreateLangInput]!) {
    commonCreateLangs(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation CommonUpdateLangById (
    $payload: CommonUpdateLangByIdInput!
    $constraint: QueryStatementInput
  ) {
    commonUpdateLangById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation CommonUpdateLangs (
    $payload: CommonUpdateLangsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    commonUpdateLangs (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation CommonDeleteLangById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    commonDeleteLangById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation CommonDeleteLangs (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    commonDeleteLangs (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
