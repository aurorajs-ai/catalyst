/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  companyId
  company {
    id
    rowId
    ticker
    name
    sector
    industry
    country
    cik
    isin
    fiscalYearEnd
    reportingCurrency
  }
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
  status
  openedAt
  closedAt
  exitReason
  exitKillCriterion
  realizedPnl
  realizedPnlPct
  benchmarkSectorReturnPct
  benchmarkMarketReturnPct
  alphaVsSectorPct
  alphaVsMarketPct
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginatePositions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginatePositions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetPositions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetPositions(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindPositionById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindPositionById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindPosition($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindPosition(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreatePosition (
    $payload: GapFinderCreatePositionInput!
  ) {
    gapFinderCreatePosition (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreatePositions($payload: [GapFinderCreatePositionInput]!) {
    gapFinderCreatePositions(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdatePositionById (
    $payload: GapFinderUpdatePositionByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdatePositionById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdatePositions (
    $payload: GapFinderUpdatePositionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdatePositions (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeletePositionById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeletePositionById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeletePositions (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeletePositions (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
