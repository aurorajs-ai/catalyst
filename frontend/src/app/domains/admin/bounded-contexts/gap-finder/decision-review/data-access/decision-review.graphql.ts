/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  decisionId
  decision {
    id
    rowId
    outcome
    comment
    discardCategory
    waitKind
    interestPriceLow
    interestPriceHigh
    ownThesis
    killCriteria
    priceAtDecision
    benchmarkSector
    benchmarkMarket
  }
  horizonMonths
  assetReturnPct
  sectorReturnPct
  marketReturnPct
  alphaVsSectorPct
  alphaVsMarketPct
  rangeReached
  computedAt
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateDecisionReviews(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateDecisionReviews(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetDecisionReviews($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetDecisionReviews(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindDecisionReviewById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindDecisionReviewById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindDecisionReview($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindDecisionReview(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateDecisionReview (
    $payload: GapFinderCreateDecisionReviewInput!
  ) {
    gapFinderCreateDecisionReview (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateDecisionReviews($payload: [GapFinderCreateDecisionReviewInput]!) {
    gapFinderCreateDecisionReviews(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateDecisionReviewById (
    $payload: GapFinderUpdateDecisionReviewByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateDecisionReviewById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateDecisionReviews (
    $payload: GapFinderUpdateDecisionReviewsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateDecisionReviews (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteDecisionReviewById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteDecisionReviewById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteDecisionReviews (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteDecisionReviews (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
