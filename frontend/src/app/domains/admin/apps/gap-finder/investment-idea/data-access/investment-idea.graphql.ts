/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  ticker
  source
  investor
  action
  capturedAt
  raw
  isStudied
  discardCategory
  discardComment
  discardedAt
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateInvestmentIdeas(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateInvestmentIdeas(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetInvestmentIdeas($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetInvestmentIdeas(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindInvestmentIdeaById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindInvestmentIdeaById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindInvestmentIdea($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindInvestmentIdea(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateInvestmentIdea (
    $payload: GapFinderCreateInvestmentIdeaInput!
  ) {
    gapFinderCreateInvestmentIdea (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateInvestmentIdeas($payload: [GapFinderCreateInvestmentIdeaInput]!) {
    gapFinderCreateInvestmentIdeas(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateInvestmentIdeaById (
    $payload: GapFinderUpdateInvestmentIdeaByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateInvestmentIdeaById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateInvestmentIdeas (
    $payload: GapFinderUpdateInvestmentIdeasInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateInvestmentIdeas (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteInvestmentIdeaById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteInvestmentIdeaById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteInvestmentIdeas (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteInvestmentIdeas (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
