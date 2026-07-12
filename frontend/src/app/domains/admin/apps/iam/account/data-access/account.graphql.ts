/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  type
  code
  email
  username
  isActive
  clientId
  client {
    id
    rowId
    grantType
    scopeOptions
    name
    isMaster
    authUrl
    redirect
    accessTokenLifetimeSeconds
    refreshTokenLifetimeSeconds
    isActive
  }
  tags
  scopes
  dApplicationCodes
  dPermissions
  dTenants
  meta
  roles {
    id
    rowId
    name
    code
    defaultRedirection
    hasHiddenVerticalNavigation
    isMaster
  }
  tenants {
    id
    rowId
    name
    code
    logo
    isActive
    meta
  }
  user {
    id
    rowId
    name
    surname
    avatar
    mobile
    langId
    isTwoFactorAuthenticationEnabled
    meta
  }
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query IamPaginateAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateAccounts(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query IamGetAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetAccounts(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query IamFindAccountById($id: ID, $constraint: QueryStatementInput) {
    object: iamFindAccountById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query IamFindAccount($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindAccount(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation IamCreateAccount (
    $payload: IamCreateAccountInput!
  ) {
    iamCreateAccount (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation IamCreateAccounts($payload: [IamCreateAccountInput]!) {
    iamCreateAccounts(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation IamUpdateAccountById (
    $payload: IamUpdateAccountByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateAccountById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation IamUpdateAccounts (
    $payload: IamUpdateAccountsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateAccounts (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation IamDeleteAccountById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    iamDeleteAccountById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation IamDeleteAccounts (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamDeleteAccounts (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Queries additionalApis
export const meAccountQuery = gql`
  query IamMeAccount {
    iamMeAccount {
      email
      username
      dPermissions
      user {
        name
        surname
      }
    }
  }
`;

export const checkPasswordMeAccountQuery = gql`
  query IamCheckPasswordMeAccount (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamCheckPasswordMeAccount (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const checkUniqueUsernameAccountQuery = gql`
  query IamCheckUniqueUsernameAccount($username: String!, $avoidUsernames: [String!]) {
    iamCheckUniqueUsernameAccount(username: $username, avoidUsernames: $avoidUsernames)
  }
`;

export const checkUniqueEmailAccountQuery = gql`
  query IamCheckUniqueEmailAccount($email: String!, $avoidEmails: [String!]) {
    iamCheckUniqueEmailAccount(email: $email, avoidEmails: $avoidEmails)
  }
`;

export const paginateWithTenantConstraintAccountsQuery = gql`
  query IamPaginateWithTenantConstraintAccounts (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamPaginateWithTenantConstraintAccounts (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Mutation additionalApis
export const updateMeAccountMutation = gql`
  mutation IamUpdateMeAccount($payload: IamUpdateAccountByIdInput!, $constraint: QueryStatementInput) {
    iamUpdateMeAccount(payload: $payload, constraint: $constraint)
  }
`;
