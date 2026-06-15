/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  name
  code
  defaultRedirection
  hasHiddenVerticalNavigation
  isMaster
  permissions {
    id
    rowId
    name
  }
  accounts {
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
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query IamPaginateRoles($query: QueryStatement, $constraint: QueryStatement) {
    pagination: iamPaginateRoles(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query IamGetRoles($query: QueryStatement, $constraint: QueryStatement) {
    objects: iamGetRoles(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query IamFindRoleById($id: ID, $constraint: QueryStatement) {
    object: iamFindRoleById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query IamFindRole($query: QueryStatement, $constraint: QueryStatement) {
    object: iamFindRole(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation IamCreateRole (
    $payload: IamCreateRoleInput!
  ) {
    iamCreateRole (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation IamCreateRoles($payload: [IamCreateRoleInput]!) {
    iamCreateRoles(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation IamUpdateRoleById (
    $payload: IamUpdateRoleByIdInput!
    $constraint: QueryStatement
  ) {
    iamUpdateRoleById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation IamUpdateRoles (
    $payload: IamUpdateRolesInput!
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    iamUpdateRoles (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation IamDeleteRoleById (
    $id: ID!
    $constraint: QueryStatement
  ) {
    iamDeleteRoleById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation IamDeleteRoles (
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    iamDeleteRoles (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Mutation additionalApis
export const inheritPermissionsRoleRoleMutation = gql`
  mutation IamInheritPermissionsRoleRole(
    $payload: IamUpdateRoleByIdInput!
    $constraint: QueryStatement
  ) {
    iamInheritPermissionsRoleRole(payload: $payload, constraint: $constraint)
  }
`;
