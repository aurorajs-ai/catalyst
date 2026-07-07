/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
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
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query BusinessPartnerPortalPaginateBusinessPartners(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateBusinessPartners(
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
  query BusinessPartnerPortalGetBusinessPartners(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetBusinessPartners(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query BusinessPartnerPortalFindBusinessPartnerById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindBusinessPartnerById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query BusinessPartnerPortalFindBusinessPartner(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindBusinessPartner(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation BusinessPartnerPortalCreateBusinessPartner (
    $payload: BusinessPartnerPortalCreateBusinessPartnerInput!
  ) {
    businessPartnerPortalCreateBusinessPartner (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation BusinessPartnerPortalCreateBusinessPartners(
    $payload: [BusinessPartnerPortalCreateBusinessPartnerInput]!
  ) {
    businessPartnerPortalCreateBusinessPartners(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation BusinessPartnerPortalUpdateBusinessPartnerById (
    $payload: BusinessPartnerPortalUpdateBusinessPartnerByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateBusinessPartnerById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation BusinessPartnerPortalUpdateBusinessPartners (
    $payload: BusinessPartnerPortalUpdateBusinessPartnersInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateBusinessPartners (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation BusinessPartnerPortalDeleteBusinessPartnerById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteBusinessPartnerById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation BusinessPartnerPortalDeleteBusinessPartners (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteBusinessPartners (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
