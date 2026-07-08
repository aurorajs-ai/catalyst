/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  positionId
  position {
    id
    rowId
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
  }
  kind
  eventDate
  price
  quantity
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginatePositionEvents(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginatePositionEvents(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetPositionEvents($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetPositionEvents(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindPositionEventById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindPositionEventById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindPositionEvent($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindPositionEvent(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreatePositionEvent (
    $payload: GapFinderCreatePositionEventInput!
  ) {
    gapFinderCreatePositionEvent (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreatePositionEvents($payload: [GapFinderCreatePositionEventInput]!) {
    gapFinderCreatePositionEvents(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdatePositionEventById (
    $payload: GapFinderUpdatePositionEventByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdatePositionEventById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdatePositionEvents (
    $payload: GapFinderUpdatePositionEventsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdatePositionEvents (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeletePositionEventById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeletePositionEventById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeletePositionEvents (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeletePositionEvents (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
