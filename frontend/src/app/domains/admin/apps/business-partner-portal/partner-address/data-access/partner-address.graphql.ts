/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreatePartnerAddressMutation,
  type BusinessPartnerPortalCreatePartnerAddressMutationVariables,
  type BusinessPartnerPortalDeletePartnerAddressByIdMutation,
  type BusinessPartnerPortalDeletePartnerAddressByIdMutationVariables,
  type BusinessPartnerPortalFindPartnerAddressByIdQuery,
  type BusinessPartnerPortalFindPartnerAddressByIdQueryVariables,
  type BusinessPartnerPortalFindPartnerAddressQuery,
  type BusinessPartnerPortalFindPartnerAddressQueryVariables,
  type BusinessPartnerPortalGetPartnerAddressesQuery,
  type BusinessPartnerPortalGetPartnerAddressesQueryVariables,
  type BusinessPartnerPortalPaginatePartnerAddressesQuery,
  type BusinessPartnerPortalPaginatePartnerAddressesQueryVariables,
  type BusinessPartnerPortalPartnerAddressFieldsFragment,
  type BusinessPartnerPortalUpdatePartnerAddressByIdMutation,
  type BusinessPartnerPortalUpdatePartnerAddressByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPartnerAddressFields: TypedDocumentNode<
  BusinessPartnerPortalPartnerAddressFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPartnerAddressFields on BusinessPartnerPortalPartnerAddress {
    rowId
    externalId
    tenantId
    tenant {
      id
      rowId
      name
      code
      logo
      isActive
      meta
      managedBy
    }
    businessPartnerId
    businessPartner {
      id
      rowId
      externalId
      type
      tin
      tinKeys
      email
      website
      phone
      phoneCountryPrefix
      phoneSanitized
      meta
    }
    type
    label
    addressLine1
    addressLine2
    city
    postalCode
    countryId
    country {
      id
      rowId
      iso3166Alpha2
      iso3166Alpha3
      iso3166Numeric
      externalId
      prefix
      image
      sort
      administrativeAreas
      latitude
      longitude
      zoom
      mapType
      name
      slug
      administrativeAreaLevel1
      administrativeAreaLevel2
      administrativeAreaLevel3
    }
    administrativeAreaLevel1Id
    administrativeAreaLevel1 {
      id
      rowId
      code
      externalId
      name
      slug
      latitude
      longitude
      zoom
      mapType
    }
    administrativeAreaLevel2Id
    administrativeAreaLevel2 {
      id
      rowId
      code
      externalId
      name
      slug
      latitude
      longitude
      zoom
      mapType
    }
    administrativeAreaLevel3Id
    administrativeAreaLevel3 {
      id
      rowId
      code
      externalId
      name
      slug
      latitude
      longitude
      zoom
      mapType
    }
    latitude
    longitude
    isPrimary
    isActive
    notes
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginatePartnerAddressesQuery,
  BusinessPartnerPortalPaginatePartnerAddressesQueryVariables
> = gql`
  query BusinessPartnerPortalPaginatePartnerAddresses(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePartnerAddresses(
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
  BusinessPartnerPortalGetPartnerAddressesQuery,
  BusinessPartnerPortalGetPartnerAddressesQueryVariables
> = gql`
  query BusinessPartnerPortalGetPartnerAddresses(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPartnerAddresses(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPartnerAddressFields
    }
  }
  ${businessPartnerPortalPartnerAddressFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPartnerAddressByIdQuery,
  BusinessPartnerPortalFindPartnerAddressByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPartnerAddressById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindPartnerAddressById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPartnerAddressFields
    }
  }
  ${businessPartnerPortalPartnerAddressFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPartnerAddressQuery,
  BusinessPartnerPortalFindPartnerAddressQueryVariables
> = gql`
  query BusinessPartnerPortalFindPartnerAddress(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPartnerAddress(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPartnerAddressFields
    }
  }
  ${businessPartnerPortalPartnerAddressFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePartnerAddressMutation,
  BusinessPartnerPortalCreatePartnerAddressMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePartnerAddress(
    $payload: BusinessPartnerPortalCreatePartnerAddressInput!
  ) {
    businessPartnerPortalCreatePartnerAddress(payload: $payload) {
      ...BusinessPartnerPortalPartnerAddressFields
    }
  }
  ${businessPartnerPortalPartnerAddressFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePartnerAddressByIdMutation,
  BusinessPartnerPortalUpdatePartnerAddressByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePartnerAddressById(
    $payload: BusinessPartnerPortalUpdatePartnerAddressByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePartnerAddressById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalPartnerAddressFields
    }
  }
  ${businessPartnerPortalPartnerAddressFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeletePartnerAddressByIdMutation,
  BusinessPartnerPortalDeletePartnerAddressByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeletePartnerAddressById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePartnerAddressById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalPartnerAddressFields
    }
  }
  ${businessPartnerPortalPartnerAddressFields}
`;
