/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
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
  nextEarnings
  notes
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateWatchlistItems(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateWatchlistItems(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetWatchlistItems($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetWatchlistItems(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindWatchlistItemById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindWatchlistItemById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindWatchlistItem($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindWatchlistItem(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateWatchlistItem (
    $payload: GapFinderCreateWatchlistItemInput!
  ) {
    gapFinderCreateWatchlistItem (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateWatchlistItems($payload: [GapFinderCreateWatchlistItemInput]!) {
    gapFinderCreateWatchlistItems(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateWatchlistItemById (
    $payload: GapFinderUpdateWatchlistItemByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateWatchlistItemById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateWatchlistItems (
    $payload: GapFinderUpdateWatchlistItemsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateWatchlistItems (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteWatchlistItemById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteWatchlistItemById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteWatchlistItems (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteWatchlistItems (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
