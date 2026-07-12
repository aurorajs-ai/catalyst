/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  studyId
  study {
    id
    rowId
    studyDate
    price
    marketCap
    enterpriseValue
    peTtm
    peFwd
    evEbitda
    evSales
    pFcf
    peg
    fcfYield
    netDebtEbitda
    debtEquity
    interestCoverage
    peerMedianPeFwd
    peerMedianEvEbitda
    peerMedianNetDebtEbitda
    sectorAvgPe
    marketAvgPe
    marketSentimentPct
    sectorSentimentPct
    assetSentimentPct
    sentimentContext
    compositeScore
    verdict
    fairValueLow
    fairValueBase
    fairValueHigh
    upsideBasePct
    thesisSummary
    sectorOutlook
    fullReport
  }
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
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateDecisions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateDecisions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetDecisions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetDecisions(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindDecisionById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindDecisionById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindDecision($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindDecision(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateDecision (
    $payload: GapFinderCreateDecisionInput!
  ) {
    gapFinderCreateDecision (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateDecisions($payload: [GapFinderCreateDecisionInput]!) {
    gapFinderCreateDecisions(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateDecisionById (
    $payload: GapFinderUpdateDecisionByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateDecisionById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateDecisions (
    $payload: GapFinderUpdateDecisionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateDecisions (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteDecisionById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteDecisionById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteDecisions (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteDecisions (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
