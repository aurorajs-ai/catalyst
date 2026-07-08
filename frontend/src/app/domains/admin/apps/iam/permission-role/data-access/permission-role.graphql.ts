/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  permission {
    id
    rowId
    name
  }
  role {
    id
    rowId
    name
    code
    defaultRedirection
    hasHiddenVerticalNavigation
    isMaster
  }
`;

// default methods
export const paginationQuery = gql`
  query IamPaginatePermissionsRoles($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginatePermissionsRoles(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query IamGetPermissionsRoles($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetPermissionsRoles(query: $query, constraint: $constraint) {
      permissionId
      roleId
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query IamFindPermissionRoleById($permissionId: ID, $roleId: ID, $constraint: QueryStatementInput) {
    object: iamFindPermissionRoleById(
      permissionId: $permissionId
      roleId: $roleId
      constraint: $constraint
    ) {
      permissionId
      roleId
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query IamFindPermissionRole($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindPermissionRole(query: $query, constraint: $constraint) {
      permissionId
      roleId
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation IamCreatePermissionRole (
    $payload: IamCreatePermissionRoleInput!
  ) {
    iamCreatePermissionRole (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation IamCreatePermissionsRoles($payload: [IamCreatePermissionRoleInput]!) {
    iamCreatePermissionsRoles(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation IamUpdatePermissionRoleById (
    $payload: IamUpdatePermissionRoleByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdatePermissionRoleById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation IamUpdatePermissionsRoles (
    $payload: IamUpdatePermissionsRolesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdatePermissionsRoles (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation IamDeletePermissionRoleById (
    $permissionId: ID!
    $roleId: ID!
    $constraint: QueryStatementInput
  ) {
    iamDeletePermissionRoleById (
      permissionId: $permissionId
      roleId: $roleId
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation IamDeletePermissionsRoles (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamDeletePermissionsRoles (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
