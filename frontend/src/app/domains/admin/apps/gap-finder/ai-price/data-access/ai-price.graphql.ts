/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  provider
  model
  inputPerMtok
  outputPerMtok
  cachedPerMtok
  validFrom
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateAiPrices($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateAiPrices(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetAiPrices($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetAiPrices(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindAiPriceById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindAiPriceById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindAiPrice($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindAiPrice(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateAiPrice (
    $payload: GapFinderCreateAiPriceInput!
  ) {
    gapFinderCreateAiPrice (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateAiPrices($payload: [GapFinderCreateAiPriceInput]!) {
    gapFinderCreateAiPrices(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateAiPriceById (
    $payload: GapFinderUpdateAiPriceByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAiPriceById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateAiPrices (
    $payload: GapFinderUpdateAiPricesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAiPrices (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteAiPriceById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAiPriceById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteAiPrices (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAiPrices (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
