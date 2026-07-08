/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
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
  peerCompanyId
  peerCompany {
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
  source
  isActive
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query GapFinderPaginatePeerGroups($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginatePeerGroups(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query GapFinderGetPeerGroups($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetPeerGroups(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query GapFinderFindPeerGroupById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindPeerGroupById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query GapFinderFindPeerGroup($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindPeerGroup(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation GapFinderCreatePeerGroup (
    $payload: GapFinderCreatePeerGroupInput!
  ) {
    gapFinderCreatePeerGroup (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation GapFinderCreatePeerGroups($payload: [GapFinderCreatePeerGroupInput]!) {
    gapFinderCreatePeerGroups(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation GapFinderUpdatePeerGroupById (
    $payload: GapFinderUpdatePeerGroupByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdatePeerGroupById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation GapFinderUpdatePeerGroups (
    $payload: GapFinderUpdatePeerGroupsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdatePeerGroups (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation GapFinderDeletePeerGroupById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    gapFinderDeletePeerGroupById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation GapFinderDeletePeerGroups (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeletePeerGroups (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
