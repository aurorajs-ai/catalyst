/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateLegalEntityMutation,
  type BusinessPartnerPortalCreateLegalEntityMutationVariables,
  type BusinessPartnerPortalDeleteLegalEntityByIdMutation,
  type BusinessPartnerPortalDeleteLegalEntityByIdMutationVariables,
  type BusinessPartnerPortalFindLegalEntityByIdQuery,
  type BusinessPartnerPortalFindLegalEntityByIdQueryVariables,
  type BusinessPartnerPortalFindLegalEntityQuery,
  type BusinessPartnerPortalFindLegalEntityQueryVariables,
  type BusinessPartnerPortalGetArchivingStatusLegalEntityQuery,
  type BusinessPartnerPortalGetArchivingStatusLegalEntityQueryVariables,
  type BusinessPartnerPortalGetLegalEntitiesQuery,
  type BusinessPartnerPortalGetLegalEntitiesQueryVariables,
  type BusinessPartnerPortalLegalEntityFieldsFragment,
  type BusinessPartnerPortalPaginateLegalEntitiesQuery,
  type BusinessPartnerPortalPaginateLegalEntitiesQueryVariables,
  type BusinessPartnerPortalTestArchiveConnectionLegalEntityMutation,
  type BusinessPartnerPortalTestArchiveConnectionLegalEntityMutationVariables,
  type BusinessPartnerPortalTestMailboxConnectionLegalEntityMutation,
  type BusinessPartnerPortalTestMailboxConnectionLegalEntityMutationVariables,
  type BusinessPartnerPortalUpdateLegalEntityByIdMutation,
  type BusinessPartnerPortalUpdateLegalEntityByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalLegalEntityFields: TypedDocumentNode<
  BusinessPartnerPortalLegalEntityFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalLegalEntityFields on BusinessPartnerPortalLegalEntity {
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
    mailboxId
    mailbox {
      id
      rowId
      name
      address
      inboundProvider
      inboundStatus
      outboundProvider
      outboundStatus
    }
    archiveFileStorageId
    archiveFileStorage {
      id
      rowId
      name
      provider
      status
    }
    sendWithUnmatchedTaxes
    sendWithAmbiguousTaxes
    rowAmountTolerance
    totalAmountTolerance
    isActive
    businessPartners {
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
    meta
    createdAt
    updatedAt
    customFieldValues {
      id
      definitionId
      valueText
      valueNumber
      valueDate
      valueBoolean
      valueOptionId
      valueOptionIds
    }
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateLegalEntitiesQuery,
  BusinessPartnerPortalPaginateLegalEntitiesQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateLegalEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateLegalEntities(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BusinessPartnerPortalGetLegalEntitiesQuery,
  BusinessPartnerPortalGetLegalEntitiesQueryVariables
> = gql`
  query BusinessPartnerPortalGetLegalEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetLegalEntities(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalLegalEntityFields
    }
  }
  ${businessPartnerPortalLegalEntityFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindLegalEntityByIdQuery,
  BusinessPartnerPortalFindLegalEntityByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindLegalEntityById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindLegalEntityById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalLegalEntityFields
    }
  }
  ${businessPartnerPortalLegalEntityFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindLegalEntityQuery,
  BusinessPartnerPortalFindLegalEntityQueryVariables
> = gql`
  query BusinessPartnerPortalFindLegalEntity(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindLegalEntity(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalLegalEntityFields
    }
  }
  ${businessPartnerPortalLegalEntityFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateLegalEntityMutation,
  BusinessPartnerPortalCreateLegalEntityMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateLegalEntity(
    $payload: BusinessPartnerPortalCreateLegalEntityInput!
  ) {
    businessPartnerPortalCreateLegalEntity(payload: $payload) {
      ...BusinessPartnerPortalLegalEntityFields
    }
  }
  ${businessPartnerPortalLegalEntityFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateLegalEntityByIdMutation,
  BusinessPartnerPortalUpdateLegalEntityByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateLegalEntityById(
    $payload: BusinessPartnerPortalUpdateLegalEntityByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateLegalEntityById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalLegalEntityFields
    }
  }
  ${businessPartnerPortalLegalEntityFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteLegalEntityByIdMutation,
  BusinessPartnerPortalDeleteLegalEntityByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteLegalEntityById($id: ID!, $constraint: QueryStatementInput) {
    businessPartnerPortalDeleteLegalEntityById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalLegalEntityFields
    }
  }
  ${businessPartnerPortalLegalEntityFields}
`;

// Mutation additionalApis
// Selection refined by hand: the backend returns a result object ({ success, errorCode,
// createdFolders }), not the bare Boolean the scaffold assumes. Only `payload.id` is read by the
// handler.
export const testMailboxConnectionLegalEntityMutation: TypedDocumentNode<
  BusinessPartnerPortalTestMailboxConnectionLegalEntityMutation,
  BusinessPartnerPortalTestMailboxConnectionLegalEntityMutationVariables
> = gql`
  mutation BusinessPartnerPortalTestMailboxConnectionLegalEntity(
    $payload: BusinessPartnerPortalUpdateLegalEntityByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalTestMailboxConnectionLegalEntity(
      payload: $payload
      constraint: $constraint
    ) {
      success
      errorCode
      createdFolders
    }
  }
`;

// Selection refined by hand, like the mailbox test: the backend returns a result object
// ({ success, errorCode }). The archive test reads the PERSISTED configuration; only `payload.id`
// is read by the handler.
export const testArchiveConnectionLegalEntityMutation: TypedDocumentNode<
  BusinessPartnerPortalTestArchiveConnectionLegalEntityMutation,
  BusinessPartnerPortalTestArchiveConnectionLegalEntityMutationVariables
> = gql`
  mutation BusinessPartnerPortalTestArchiveConnectionLegalEntity(
    $payload: BusinessPartnerPortalUpdateLegalEntityByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalTestArchiveConnectionLegalEntity(
      payload: $payload
      constraint: $constraint
    ) {
      success
      errorCode
    }
  }
`;

// Whether the installation archives invoices (false when the empty archive adapter is bound).
export const getArchivingStatusLegalEntityQuery: TypedDocumentNode<
  BusinessPartnerPortalGetArchivingStatusLegalEntityQuery,
  BusinessPartnerPortalGetArchivingStatusLegalEntityQueryVariables
> = gql`
  query BusinessPartnerPortalGetArchivingStatusLegalEntity {
    businessPartnerPortalGetArchivingStatusLegalEntity {
      isEnabled
    }
  }
`;
