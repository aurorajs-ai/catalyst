/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  ticker
  origin
  note
  status
  currentStep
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
  error
  startedAt
  finishedAt
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateStudyRuns($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateStudyRuns(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetStudyRuns($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetStudyRuns(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindStudyRunById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindStudyRunById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindStudyRun($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindStudyRun(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateStudyRun (
    $payload: GapFinderCreateStudyRunInput!
  ) {
    gapFinderCreateStudyRun (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateStudyRuns($payload: [GapFinderCreateStudyRunInput]!) {
    gapFinderCreateStudyRuns(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateStudyRunById (
    $payload: GapFinderUpdateStudyRunByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateStudyRunById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateStudyRuns (
    $payload: GapFinderUpdateStudyRunsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateStudyRuns (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteStudyRunById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteStudyRunById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteStudyRuns (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteStudyRuns (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
