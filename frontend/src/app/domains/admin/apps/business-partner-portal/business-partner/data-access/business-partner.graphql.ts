/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalBusinessPartnerFieldsFragment,
  type BusinessPartnerPortalCreateBusinessPartnerMutation,
  type BusinessPartnerPortalCreateBusinessPartnerMutationVariables,
  type BusinessPartnerPortalDeleteBusinessPartnerByIdMutation,
  type BusinessPartnerPortalDeleteBusinessPartnerByIdMutationVariables,
  type BusinessPartnerPortalFindBusinessPartnerByIdQuery,
  type BusinessPartnerPortalFindBusinessPartnerByIdQueryVariables,
  type BusinessPartnerPortalFindBusinessPartnerQuery,
  type BusinessPartnerPortalFindBusinessPartnerQueryVariables,
  type BusinessPartnerPortalGetBusinessPartnersQuery,
  type BusinessPartnerPortalGetBusinessPartnersQueryVariables,
  type BusinessPartnerPortalPaginateBusinessPartnersQuery,
  type BusinessPartnerPortalPaginateBusinessPartnersQueryVariables,
  type BusinessPartnerPortalUpdateBusinessPartnerByIdMutation,
  type BusinessPartnerPortalUpdateBusinessPartnerByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalBusinessPartnerFields: TypedDocumentNode<
  BusinessPartnerPortalBusinessPartnerFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalBusinessPartnerFields on BusinessPartnerPortalBusinessPartner {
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
    tinKeys
    purchasesFiscalPositionId
    purchasesFiscalPosition {
      id
      rowId
      code
      name
      description
      isActive
    }
    email
    website
    phone
    phoneCountryPrefix
    phoneSanitized
    legalEntities {
      id
      rowId
      code
      externalId
      name
      legalName
      tin
      registrationNumber
      addressLine1
      addressLine2
      city
      postalCode
      mailboxAddress
      isConfigurationComplete
      isActive
      meta
    }
    meta
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateBusinessPartnersQuery,
  BusinessPartnerPortalPaginateBusinessPartnersQueryVariables
> = gql`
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

export const getQuery: TypedDocumentNode<
  BusinessPartnerPortalGetBusinessPartnersQuery,
  BusinessPartnerPortalGetBusinessPartnersQueryVariables
> = gql`
  query BusinessPartnerPortalGetBusinessPartners(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetBusinessPartners(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalBusinessPartnerFields
    }
  }
  ${businessPartnerPortalBusinessPartnerFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindBusinessPartnerByIdQuery,
  BusinessPartnerPortalFindBusinessPartnerByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindBusinessPartnerById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindBusinessPartnerById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalBusinessPartnerFields
    }
  }
  ${businessPartnerPortalBusinessPartnerFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindBusinessPartnerQuery,
  BusinessPartnerPortalFindBusinessPartnerQueryVariables
> = gql`
  query BusinessPartnerPortalFindBusinessPartner(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindBusinessPartner(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalBusinessPartnerFields
    }
  }
  ${businessPartnerPortalBusinessPartnerFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateBusinessPartnerMutation,
  BusinessPartnerPortalCreateBusinessPartnerMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateBusinessPartner(
    $payload: BusinessPartnerPortalCreateBusinessPartnerInput!
  ) {
    businessPartnerPortalCreateBusinessPartner(payload: $payload) {
      ...BusinessPartnerPortalBusinessPartnerFields
    }
  }
  ${businessPartnerPortalBusinessPartnerFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateBusinessPartnerByIdMutation,
  BusinessPartnerPortalUpdateBusinessPartnerByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateBusinessPartnerById(
    $payload: BusinessPartnerPortalUpdateBusinessPartnerByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateBusinessPartnerById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalBusinessPartnerFields
    }
  }
  ${businessPartnerPortalBusinessPartnerFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteBusinessPartnerByIdMutation,
  BusinessPartnerPortalDeleteBusinessPartnerByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteBusinessPartnerById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteBusinessPartnerById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalBusinessPartnerFields
    }
  }
  ${businessPartnerPortalBusinessPartnerFields}
`;
