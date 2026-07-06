/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  scope
  scopeKey
  snapshotDate
  vix
  vixTermRatio
  putCall
  aaiiSpread
  hySpread
  breadthPctAbove200Ma
  relStrength3M
  etfFlows1M
  newsSentiment
  socialBullRatio
  mentionVolume
  shortInterestPct
  daysToCover
  ivRank
  revisionRatio
  insiderNetBuys
  compositeScore
  percentile1Y
  raw
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateSentimentSnapshots(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateSentimentSnapshots(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetSentimentSnapshots(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetSentimentSnapshots(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindSentimentSnapshotById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindSentimentSnapshotById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindSentimentSnapshot(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: gapFinderFindSentimentSnapshot(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateSentimentSnapshot (
    $payload: GapFinderCreateSentimentSnapshotInput!
  ) {
    gapFinderCreateSentimentSnapshot (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateSentimentSnapshots($payload: [GapFinderCreateSentimentSnapshotInput]!) {
    gapFinderCreateSentimentSnapshots(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateSentimentSnapshotById (
    $payload: GapFinderUpdateSentimentSnapshotByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateSentimentSnapshotById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateSentimentSnapshots (
    $payload: GapFinderUpdateSentimentSnapshotsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateSentimentSnapshots (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteSentimentSnapshotById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteSentimentSnapshotById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteSentimentSnapshots (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteSentimentSnapshots (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
