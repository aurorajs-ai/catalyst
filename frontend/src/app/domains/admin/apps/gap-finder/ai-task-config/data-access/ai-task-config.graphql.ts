/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  task
  provider
  model
  params
  fallback
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginateAiTaskConfigs(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateAiTaskConfigs(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetAiTaskConfigs($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetAiTaskConfigs(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindAiTaskConfigById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindAiTaskConfigById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindAiTaskConfig($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindAiTaskConfig(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreateAiTaskConfig (
    $payload: GapFinderCreateAiTaskConfigInput!
  ) {
    gapFinderCreateAiTaskConfig (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreateAiTaskConfigs($payload: [GapFinderCreateAiTaskConfigInput]!) {
    gapFinderCreateAiTaskConfigs(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdateAiTaskConfigById (
    $payload: GapFinderUpdateAiTaskConfigByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAiTaskConfigById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdateAiTaskConfigs (
    $payload: GapFinderUpdateAiTaskConfigsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAiTaskConfigs (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeleteAiTaskConfigById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAiTaskConfigById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeleteAiTaskConfigs (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAiTaskConfigs (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
