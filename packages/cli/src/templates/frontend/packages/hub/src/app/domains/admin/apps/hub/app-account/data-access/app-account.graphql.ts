/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  app {
    id
    rowId
    code
    name
    description
    url
    icon
    color
    sort
    isActive
  }
  account {
    id
    rowId
    type
    code
    email
    username
    isActive
    tags
    scopes
    dApplicationCodes
    dPermissions
    dTenants
    meta
  }
  isFavorite
  sort
`;

// default methods
export const paginationQuery = gql`
  query HubPaginateAppsAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: hubPaginateAppsAccounts(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query HubGetAppsAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: hubGetAppsAccounts(query: $query, constraint: $constraint) {
      appId
      accountId
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query HubFindAppAccountById($appId: ID, $accountId: ID, $constraint: QueryStatementInput) {
    object: hubFindAppAccountById(appId: $appId, accountId: $accountId, constraint: $constraint) {
      appId
      accountId
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query HubFindAppAccount($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: hubFindAppAccount(query: $query, constraint: $constraint) {
      appId
      accountId
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation HubCreateAppAccount (
    $payload: HubCreateAppAccountInput!
  ) {
    hubCreateAppAccount (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation HubCreateAppsAccounts($payload: [HubCreateAppAccountInput]!) {
    hubCreateAppsAccounts(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation HubUpdateAppAccountById (
    $payload: HubUpdateAppAccountByIdInput!
    $constraint: QueryStatementInput
  ) {
    hubUpdateAppAccountById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation HubUpdateAppsAccounts (
    $payload: HubUpdateAppsAccountsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    hubUpdateAppsAccounts (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation HubDeleteAppAccountById (
    $appId: ID!
    $accountId: ID!
    $constraint: QueryStatementInput
  ) {
    hubDeleteAppAccountById (
      appId: $appId
      accountId: $accountId
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation HubDeleteAppsAccounts (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    hubDeleteAppsAccounts (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
