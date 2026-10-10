/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner-legal-entity.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalBusinessPartnerLegalEntityFieldsFragment,
  type BusinessPartnerPortalCreateBusinessPartnerLegalEntityMutation,
  type BusinessPartnerPortalCreateBusinessPartnerLegalEntityMutationVariables,
  type BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesMutation,
  type BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesMutationVariables,
  type BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdMutation,
  type BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdMutationVariables,
  type BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesMutation,
  type BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesMutationVariables,
  type BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdQuery,
  type BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdQueryVariables,
  type BusinessPartnerPortalFindBusinessPartnerLegalEntityQuery,
  type BusinessPartnerPortalFindBusinessPartnerLegalEntityQueryVariables,
  type BusinessPartnerPortalGetBusinessPartnersLegalEntitiesQuery,
  type BusinessPartnerPortalGetBusinessPartnersLegalEntitiesQueryVariables,
  type BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesQuery,
  type BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesQueryVariables,
  type BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdMutation,
  type BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdMutationVariables,
  type BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesMutation,
  type BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalBusinessPartnerLegalEntityFields: TypedDocumentNode<
  BusinessPartnerPortalBusinessPartnerLegalEntityFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalBusinessPartnerLegalEntityFields on BusinessPartnerPortalBusinessPartnerLegalEntity {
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
    legalEntity {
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
      mailboxProvider
      mailboxAddress
      isConfigurationComplete
      sendWithUnmatchedTaxes
      rowAmountTolerance
      totalAmountTolerance
      isActive
      meta
    }
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesQuery,
  BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateBusinessPartnersLegalEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateBusinessPartnersLegalEntities(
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
  BusinessPartnerPortalGetBusinessPartnersLegalEntitiesQuery,
  BusinessPartnerPortalGetBusinessPartnersLegalEntitiesQueryVariables
> = gql`
  query BusinessPartnerPortalGetBusinessPartnersLegalEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetBusinessPartnersLegalEntities(
      query: $query
      constraint: $constraint
    ) {
      businessPartnerId
      legalEntityId
      ...BusinessPartnerPortalBusinessPartnerLegalEntityFields
    }
  }
  ${businessPartnerPortalBusinessPartnerLegalEntityFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdQuery,
  BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindBusinessPartnerLegalEntityById(
    $businessPartnerId: ID
    $legalEntityId: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindBusinessPartnerLegalEntityById(
      businessPartnerId: $businessPartnerId
      legalEntityId: $legalEntityId
      constraint: $constraint
    ) {
      businessPartnerId
      legalEntityId
      ...BusinessPartnerPortalBusinessPartnerLegalEntityFields
    }
  }
  ${businessPartnerPortalBusinessPartnerLegalEntityFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindBusinessPartnerLegalEntityQuery,
  BusinessPartnerPortalFindBusinessPartnerLegalEntityQueryVariables
> = gql`
  query BusinessPartnerPortalFindBusinessPartnerLegalEntity(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindBusinessPartnerLegalEntity(
      query: $query
      constraint: $constraint
    ) {
      businessPartnerId
      legalEntityId
      ...BusinessPartnerPortalBusinessPartnerLegalEntityFields
    }
  }
  ${businessPartnerPortalBusinessPartnerLegalEntityFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityMutation,
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateBusinessPartnerLegalEntity(
    $payload: BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput!
  ) {
    businessPartnerPortalCreateBusinessPartnerLegalEntity(payload: $payload) {
      ...BusinessPartnerPortalBusinessPartnerLegalEntityFields
    }
  }
  ${businessPartnerPortalBusinessPartnerLegalEntityFields}
`;

export const insertMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesMutation,
  BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateBusinessPartnersLegalEntities(
    $payload: [BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput]!
  ) {
    businessPartnerPortalCreateBusinessPartnersLegalEntities(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdMutation,
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateBusinessPartnerLegalEntityById(
    $payload: BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateBusinessPartnerLegalEntityById(
      payload: $payload
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalBusinessPartnerLegalEntityFields
    }
  }
  ${businessPartnerPortalBusinessPartnerLegalEntityFields}
`;

export const updateMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesMutation,
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateBusinessPartnersLegalEntities(
    $payload: BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateBusinessPartnersLegalEntities(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalBusinessPartnerLegalEntityFields
    }
  }
  ${businessPartnerPortalBusinessPartnerLegalEntityFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdMutation,
  BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteBusinessPartnerLegalEntityById(
    $businessPartnerId: ID!
    $legalEntityId: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteBusinessPartnerLegalEntityById(
      businessPartnerId: $businessPartnerId
      legalEntityId: $legalEntityId
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalBusinessPartnerLegalEntityFields
    }
  }
  ${businessPartnerPortalBusinessPartnerLegalEntityFields}
`;

export const deleteMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesMutation,
  BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteBusinessPartnersLegalEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteBusinessPartnersLegalEntities(
      query: $query
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalBusinessPartnerLegalEntityFields
    }
  }
  ${businessPartnerPortalBusinessPartnerLegalEntityFields}
`;
