/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  calledAt
  provider
  model
  task
  inputTokens
  outputTokens
  cachedTokens
  costUsd
  studyRunId
  studyRun {
    id
    rowId
    ticker
    origin
    note
    status
    currentStep
    error
    startedAt
    finishedAt
  }
  promptVersion
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateAiUsages($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateAiUsages(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetAiUsages($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetAiUsages(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindAiUsageById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindAiUsageById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindAiUsage($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindAiUsage(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateAiUsage (
    $payload: GapFinderCreateAiUsageInput!
  ) {
    gapFinderCreateAiUsage (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateAiUsages($payload: [GapFinderCreateAiUsageInput]!) {
    gapFinderCreateAiUsages(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateAiUsageById (
    $payload: GapFinderUpdateAiUsageByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAiUsageById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateAiUsages (
    $payload: GapFinderUpdateAiUsagesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAiUsages (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteAiUsageById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAiUsageById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteAiUsages (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAiUsages (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
