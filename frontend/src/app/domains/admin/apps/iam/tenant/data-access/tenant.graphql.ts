/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  parentId
  parent {
    id
    rowId
    name
    code
    logo
    isActive
    meta
  }
  name
  code
  logo
  isActive
  meta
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
  query IamPaginateTenants($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateTenants(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query IamGetTenants($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetTenants(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query IamFindTenantById($id: ID, $constraint: QueryStatementInput) {
    object: iamFindTenantById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query IamFindTenant($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindTenant(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation IamCreateTenant (
    $payload: IamCreateTenantInput!
  ) {
    iamCreateTenant (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation IamCreateTenants($payload: [IamCreateTenantInput]!) {
    iamCreateTenants(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation IamUpdateTenantById (
    $payload: IamUpdateTenantByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateTenantById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation IamUpdateTenants (
    $payload: IamUpdateTenantsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateTenants (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation IamDeleteTenantById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    iamDeleteTenantById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation IamDeleteTenants (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamDeleteTenants (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Queries additionalApis
export const getWithTenantConstraintTenantsQuery = gql`
  query IamGetWithTenantConstraintTenants (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamGetWithTenantConstraintTenants (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const paginateWithTenantConstraintTenantsQuery = gql`
  query IamPaginateWithTenantConstraintTenants (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamPaginateWithTenantConstraintTenants (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
