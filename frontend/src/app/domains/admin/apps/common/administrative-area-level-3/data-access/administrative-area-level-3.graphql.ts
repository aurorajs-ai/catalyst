/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type CommonAdministrativeAreaLevel3FieldsFragment,
  type CommonCreateAdministrativeAreaLevel3Mutation,
  type CommonCreateAdministrativeAreaLevel3MutationVariables,
  type CommonCreateAdministrativeAreasLevel3Mutation,
  type CommonCreateAdministrativeAreasLevel3MutationVariables,
  type CommonDeleteAdministrativeAreaLevel3ByIdMutation,
  type CommonDeleteAdministrativeAreaLevel3ByIdMutationVariables,
  type CommonFindAdministrativeAreaLevel3ByIdQuery,
  type CommonFindAdministrativeAreaLevel3ByIdQueryVariables,
  type CommonFindAdministrativeAreaLevel3Query,
  type CommonFindAdministrativeAreaLevel3QueryVariables,
  type CommonGetAdministrativeAreasLevel3Query,
  type CommonGetAdministrativeAreasLevel3QueryVariables,
  type CommonPaginateAdministrativeAreasLevel3Query,
  type CommonPaginateAdministrativeAreasLevel3QueryVariables,
  type CommonUpdateAdministrativeAreaLevel3ByIdMutation,
  type CommonUpdateAdministrativeAreaLevel3ByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const commonAdministrativeAreaLevel3Fields: TypedDocumentNode<
  CommonAdministrativeAreaLevel3FieldsFragment,
  unknown
> = gql`
  fragment CommonAdministrativeAreaLevel3Fields on CommonAdministrativeAreaLevel3 {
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
  CommonPaginateAdministrativeAreasLevel3Query,
  CommonPaginateAdministrativeAreasLevel3QueryVariables
> = gql`
  query CommonPaginateAdministrativeAreasLevel3(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: commonPaginateAdministrativeAreasLevel3(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  CommonGetAdministrativeAreasLevel3Query,
  CommonGetAdministrativeAreasLevel3QueryVariables
> = gql`
  query CommonGetAdministrativeAreasLevel3(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: commonGetAdministrativeAreasLevel3(query: $query, constraint: $constraint) {
      id
      ...CommonAdministrativeAreaLevel3Fields
    }
  }
  ${commonAdministrativeAreaLevel3Fields}
`;

export const findByIdQuery: TypedDocumentNode<
  CommonFindAdministrativeAreaLevel3ByIdQuery,
  CommonFindAdministrativeAreaLevel3ByIdQueryVariables
> = gql`
  query CommonFindAdministrativeAreaLevel3ById($id: ID, $constraint: QueryStatementInput) {
    object: commonFindAdministrativeAreaLevel3ById(id: $id, constraint: $constraint) {
      id
      ...CommonAdministrativeAreaLevel3Fields
    }
  }
  ${commonAdministrativeAreaLevel3Fields}
`;

export const findQuery: TypedDocumentNode<
  CommonFindAdministrativeAreaLevel3Query,
  CommonFindAdministrativeAreaLevel3QueryVariables
> = gql`
  query CommonFindAdministrativeAreaLevel3(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: commonFindAdministrativeAreaLevel3(query: $query, constraint: $constraint) {
      id
      ...CommonAdministrativeAreaLevel3Fields
    }
  }
  ${commonAdministrativeAreaLevel3Fields}
`;

export const createMutation: TypedDocumentNode<
  CommonCreateAdministrativeAreaLevel3Mutation,
  CommonCreateAdministrativeAreaLevel3MutationVariables
> = gql`
  mutation CommonCreateAdministrativeAreaLevel3(
    $payload: CommonCreateAdministrativeAreaLevel3Input!
  ) {
    commonCreateAdministrativeAreaLevel3(payload: $payload) {
      ...CommonAdministrativeAreaLevel3Fields
    }
  }
  ${commonAdministrativeAreaLevel3Fields}
`;

export const insertMutation: TypedDocumentNode<
  CommonCreateAdministrativeAreasLevel3Mutation,
  CommonCreateAdministrativeAreasLevel3MutationVariables
> = gql`
  mutation CommonCreateAdministrativeAreasLevel3(
    $payload: [CommonCreateAdministrativeAreaLevel3Input]!
  ) {
    commonCreateAdministrativeAreasLevel3(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  CommonUpdateAdministrativeAreaLevel3ByIdMutation,
  CommonUpdateAdministrativeAreaLevel3ByIdMutationVariables
> = gql`
  mutation CommonUpdateAdministrativeAreaLevel3ById(
    $payload: CommonUpdateAdministrativeAreaLevel3ByIdInput!
    $constraint: QueryStatementInput
  ) {
    commonUpdateAdministrativeAreaLevel3ById(payload: $payload, constraint: $constraint) {
      ...CommonAdministrativeAreaLevel3Fields
    }
  }
  ${commonAdministrativeAreaLevel3Fields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  CommonDeleteAdministrativeAreaLevel3ByIdMutation,
  CommonDeleteAdministrativeAreaLevel3ByIdMutationVariables
> = gql`
  mutation CommonDeleteAdministrativeAreaLevel3ById($id: ID!, $constraint: QueryStatementInput) {
    commonDeleteAdministrativeAreaLevel3ById(id: $id, constraint: $constraint) {
      ...CommonAdministrativeAreaLevel3Fields
    }
  }
  ${commonAdministrativeAreaLevel3Fields}
`;
