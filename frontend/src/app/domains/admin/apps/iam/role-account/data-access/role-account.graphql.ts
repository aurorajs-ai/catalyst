/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  role {
    id
    rowId
    name
    code
    defaultRedirection
    hasHiddenVerticalNavigation
    isMaster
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
`;

// default methods
export const paginationQuery = gql`
  query IamPaginateRolesAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateRolesAccounts(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query IamGetRolesAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetRolesAccounts(query: $query, constraint: $constraint) {
      roleId
      accountId
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query IamFindRoleAccountById($roleId: ID, $accountId: ID, $constraint: QueryStatementInput) {
    object: iamFindRoleAccountById(
      roleId: $roleId
      accountId: $accountId
      constraint: $constraint
    ) {
      roleId
      accountId
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query IamFindRoleAccount($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindRoleAccount(query: $query, constraint: $constraint) {
      roleId
      accountId
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation IamCreateRoleAccount (
    $payload: IamCreateRoleAccountInput!
  ) {
    iamCreateRoleAccount (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation IamCreateRolesAccounts($payload: [IamCreateRoleAccountInput]!) {
    iamCreateRolesAccounts(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation IamUpdateRoleAccountById (
    $payload: IamUpdateRoleAccountByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateRoleAccountById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation IamUpdateRolesAccounts (
    $payload: IamUpdateRolesAccountsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateRolesAccounts (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation IamDeleteRoleAccountById (
    $roleId: ID!
    $accountId: ID!
    $constraint: QueryStatementInput
  ) {
    iamDeleteRoleAccountById (
      roleId: $roleId
      accountId: $accountId
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation IamDeleteRolesAccounts (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamDeleteRolesAccounts (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
