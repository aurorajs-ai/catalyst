/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type CommonAdministrativeAreaLevel2FieldsFragment,
  type CommonCreateAdministrativeAreaLevel2Mutation,
  type CommonCreateAdministrativeAreaLevel2MutationVariables,
  type CommonCreateAdministrativeAreasLevel2Mutation,
  type CommonCreateAdministrativeAreasLevel2MutationVariables,
  type CommonDeleteAdministrativeAreaLevel2ByIdMutation,
  type CommonDeleteAdministrativeAreaLevel2ByIdMutationVariables,
  type CommonFindAdministrativeAreaLevel2ByIdQuery,
  type CommonFindAdministrativeAreaLevel2ByIdQueryVariables,
  type CommonFindAdministrativeAreaLevel2Query,
  type CommonFindAdministrativeAreaLevel2QueryVariables,
  type CommonGetAdministrativeAreasLevel2Query,
  type CommonGetAdministrativeAreasLevel2QueryVariables,
  type CommonPaginateAdministrativeAreasLevel2Query,
  type CommonPaginateAdministrativeAreasLevel2QueryVariables,
  type CommonUpdateAdministrativeAreaLevel2ByIdMutation,
  type CommonUpdateAdministrativeAreaLevel2ByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const commonAdministrativeAreaLevel2Fields: TypedDocumentNode<
  CommonAdministrativeAreaLevel2FieldsFragment,
  unknown
> = gql`
  fragment CommonAdministrativeAreaLevel2Fields on CommonAdministrativeAreaLevel2 {
    rowId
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
    code
    externalId
    name
    slug
    latitude
    longitude
    zoom
    mapType
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  CommonPaginateAdministrativeAreasLevel2Query,
  CommonPaginateAdministrativeAreasLevel2QueryVariables
> = gql`
  query CommonPaginateAdministrativeAreasLevel2(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: commonPaginateAdministrativeAreasLevel2(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  CommonGetAdministrativeAreasLevel2Query,
  CommonGetAdministrativeAreasLevel2QueryVariables
> = gql`
  query CommonGetAdministrativeAreasLevel2(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: commonGetAdministrativeAreasLevel2(query: $query, constraint: $constraint) {
      id
      ...CommonAdministrativeAreaLevel2Fields
    }
  }
  ${commonAdministrativeAreaLevel2Fields}
`;

export const findByIdQuery: TypedDocumentNode<
  CommonFindAdministrativeAreaLevel2ByIdQuery,
  CommonFindAdministrativeAreaLevel2ByIdQueryVariables
> = gql`
  query CommonFindAdministrativeAreaLevel2ById($id: ID, $constraint: QueryStatementInput) {
    object: commonFindAdministrativeAreaLevel2ById(id: $id, constraint: $constraint) {
      id
      ...CommonAdministrativeAreaLevel2Fields
    }
  }
  ${commonAdministrativeAreaLevel2Fields}
`;

export const findQuery: TypedDocumentNode<
  CommonFindAdministrativeAreaLevel2Query,
  CommonFindAdministrativeAreaLevel2QueryVariables
> = gql`
  query CommonFindAdministrativeAreaLevel2(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: commonFindAdministrativeAreaLevel2(query: $query, constraint: $constraint) {
      id
      ...CommonAdministrativeAreaLevel2Fields
    }
  }
  ${commonAdministrativeAreaLevel2Fields}
`;

export const createMutation: TypedDocumentNode<
  CommonCreateAdministrativeAreaLevel2Mutation,
  CommonCreateAdministrativeAreaLevel2MutationVariables
> = gql`
  mutation CommonCreateAdministrativeAreaLevel2(
    $payload: CommonCreateAdministrativeAreaLevel2Input!
  ) {
    commonCreateAdministrativeAreaLevel2(payload: $payload) {
      ...CommonAdministrativeAreaLevel2Fields
    }
  }
  ${commonAdministrativeAreaLevel2Fields}
`;

export const insertMutation: TypedDocumentNode<
  CommonCreateAdministrativeAreasLevel2Mutation,
  CommonCreateAdministrativeAreasLevel2MutationVariables
> = gql`
  mutation CommonCreateAdministrativeAreasLevel2(
    $payload: [CommonCreateAdministrativeAreaLevel2Input]!
  ) {
    commonCreateAdministrativeAreasLevel2(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  CommonUpdateAdministrativeAreaLevel2ByIdMutation,
  CommonUpdateAdministrativeAreaLevel2ByIdMutationVariables
> = gql`
  mutation CommonUpdateAdministrativeAreaLevel2ById(
    $payload: CommonUpdateAdministrativeAreaLevel2ByIdInput!
    $constraint: QueryStatementInput
  ) {
    commonUpdateAdministrativeAreaLevel2ById(payload: $payload, constraint: $constraint) {
      ...CommonAdministrativeAreaLevel2Fields
    }
  }
  ${commonAdministrativeAreaLevel2Fields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  CommonDeleteAdministrativeAreaLevel2ByIdMutation,
  CommonDeleteAdministrativeAreaLevel2ByIdMutationVariables
> = gql`
  mutation CommonDeleteAdministrativeAreaLevel2ById($id: ID!, $constraint: QueryStatementInput) {
    commonDeleteAdministrativeAreaLevel2ById(id: $id, constraint: $constraint) {
      ...CommonAdministrativeAreaLevel2Fields
    }
  }
  ${commonAdministrativeAreaLevel2Fields}
`;
