/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  tenantId
  tenant {
    id
    rowId
    name
    code
    logo
    isActive
    meta
  }
  businessPartnerId
  businessPartner {
    id
    rowId
    externalId
    type
    tin
    email
    website
    phone
    phoneCountryPrefix
    phoneSanitized
    meta
  }
  firstName
  lastName
  position
  department
  email
  phone
  phoneCountryPrefix
  phoneSanitized
  mobile
  mobileCountryPrefix
  mobileSanitized
  isPrincipal
  isActive
  isUser
  accountId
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
  notes
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query BusinessPartnerPortalPaginatePartnerContacts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePartnerContacts(
      query: $query
      constraint: $constraint
    ) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query BusinessPartnerPortalGetPartnerContacts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPartnerContacts(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query BusinessPartnerPortalFindPartnerContactById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindPartnerContactById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query BusinessPartnerPortalFindPartnerContact(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPartnerContact(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation BusinessPartnerPortalCreatePartnerContact (
    $payload: BusinessPartnerPortalCreatePartnerContactInput!
  ) {
    businessPartnerPortalCreatePartnerContact (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation BusinessPartnerPortalCreatePartnerContacts(
    $payload: [BusinessPartnerPortalCreatePartnerContactInput]!
  ) {
    businessPartnerPortalCreatePartnerContacts(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation BusinessPartnerPortalUpdatePartnerContactById (
    $payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePartnerContactById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation BusinessPartnerPortalUpdatePartnerContacts (
    $payload: BusinessPartnerPortalUpdatePartnerContactsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePartnerContacts (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation BusinessPartnerPortalDeletePartnerContactById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePartnerContactById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation BusinessPartnerPortalDeletePartnerContacts (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePartnerContacts (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Queries additionalApis
export const paginatePartnerContactTenantQuery = gql`
  query BusinessPartnerPortalPaginatePartnerContactTenant (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalPaginatePartnerContactTenant (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const findByIdPartnerContactTenantQuery = gql`
  query BusinessPartnerPortalFindByIdPartnerContactTenant (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalFindByIdPartnerContactTenant (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Mutation additionalApis
export const createPartnerContactTenantMutation = gql`
  mutation BusinessPartnerPortalCreatePartnerContactTenant(
    $payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalCreatePartnerContactTenant(payload: $payload, constraint: $constraint)
  }
`;

export const updateByIdPartnerContactTenantMutation = gql`
  mutation BusinessPartnerPortalUpdateByIdPartnerContactTenant(
    $payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateByIdPartnerContactTenant(payload: $payload, constraint: $constraint)
  }
`;

export const deleteByIdPartnerContactTenantMutation = gql`
  mutation BusinessPartnerPortalDeleteByIdPartnerContactTenant(
    $payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteByIdPartnerContactTenant(payload: $payload, constraint: $constraint)
  }
`;
