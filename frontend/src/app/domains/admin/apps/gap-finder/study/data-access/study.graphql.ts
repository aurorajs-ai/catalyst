/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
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
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateStudies($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateStudies(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetStudies($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetStudies(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindStudyById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindStudyById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindStudy($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindStudy(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateStudy (
    $payload: GapFinderCreateStudyInput!
  ) {
    gapFinderCreateStudy (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateStudies($payload: [GapFinderCreateStudyInput]!) {
    gapFinderCreateStudies(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateStudyById (
    $payload: GapFinderUpdateStudyByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateStudyById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateStudies (
    $payload: GapFinderUpdateStudiesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateStudies (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteStudyById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteStudyById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteStudies (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteStudies (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
