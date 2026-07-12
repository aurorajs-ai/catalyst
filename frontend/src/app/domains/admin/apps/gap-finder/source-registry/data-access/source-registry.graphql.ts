/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  code
  capabilities
  isActive
  lastHealthcheck
  health
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateSourceRegistries(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateSourceRegistries(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetSourceRegistries(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetSourceRegistries(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindSourceRegistryById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindSourceRegistryById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindSourceRegistry($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindSourceRegistry(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateSourceRegistry (
    $payload: GapFinderCreateSourceRegistryInput!
  ) {
    gapFinderCreateSourceRegistry (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateSourceRegistries($payload: [GapFinderCreateSourceRegistryInput]!) {
    gapFinderCreateSourceRegistries(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateSourceRegistryById (
    $payload: GapFinderUpdateSourceRegistryByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateSourceRegistryById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateSourceRegistries (
    $payload: GapFinderUpdateSourceRegistriesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateSourceRegistries (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteSourceRegistryById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteSourceRegistryById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteSourceRegistries (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteSourceRegistries (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
