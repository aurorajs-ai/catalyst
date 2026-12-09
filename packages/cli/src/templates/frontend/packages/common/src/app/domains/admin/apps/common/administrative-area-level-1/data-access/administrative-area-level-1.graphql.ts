/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type CommonAdministrativeAreaLevel1FieldsFragment,
  type CommonCreateAdministrativeAreaLevel1Mutation,
  type CommonCreateAdministrativeAreaLevel1MutationVariables,
  type CommonCreateAdministrativeAreasLevel1Mutation,
  type CommonCreateAdministrativeAreasLevel1MutationVariables,
  type CommonDeleteAdministrativeAreaLevel1ByIdMutation,
  type CommonDeleteAdministrativeAreaLevel1ByIdMutationVariables,
  type CommonFindAdministrativeAreaLevel1ByIdQuery,
  type CommonFindAdministrativeAreaLevel1ByIdQueryVariables,
  type CommonFindAdministrativeAreaLevel1Query,
  type CommonFindAdministrativeAreaLevel1QueryVariables,
  type CommonGetAdministrativeAreasLevel1Query,
  type CommonGetAdministrativeAreasLevel1QueryVariables,
  type CommonPaginateAdministrativeAreasLevel1Query,
  type CommonPaginateAdministrativeAreasLevel1QueryVariables,
  type CommonUpdateAdministrativeAreaLevel1ByIdMutation,
  type CommonUpdateAdministrativeAreaLevel1ByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const commonAdministrativeAreaLevel1Fields: TypedDocumentNode<
  CommonAdministrativeAreaLevel1FieldsFragment,
  unknown
> = gql`
  fragment CommonAdministrativeAreaLevel1Fields on CommonAdministrativeAreaLevel1 {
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
  CommonPaginateAdministrativeAreasLevel1Query,
  CommonPaginateAdministrativeAreasLevel1QueryVariables
> = gql`
  query CommonPaginateAdministrativeAreasLevel1(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: commonPaginateAdministrativeAreasLevel1(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  CommonGetAdministrativeAreasLevel1Query,
  CommonGetAdministrativeAreasLevel1QueryVariables
> = gql`
  query CommonGetAdministrativeAreasLevel1(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: commonGetAdministrativeAreasLevel1(query: $query, constraint: $constraint) {
      id
      ...CommonAdministrativeAreaLevel1Fields
    }
  }
  ${commonAdministrativeAreaLevel1Fields}
`;

export const findByIdQuery: TypedDocumentNode<
  CommonFindAdministrativeAreaLevel1ByIdQuery,
  CommonFindAdministrativeAreaLevel1ByIdQueryVariables
> = gql`
  query CommonFindAdministrativeAreaLevel1ById($id: ID, $constraint: QueryStatementInput) {
    object: commonFindAdministrativeAreaLevel1ById(id: $id, constraint: $constraint) {
      id
      ...CommonAdministrativeAreaLevel1Fields
    }
  }
  ${commonAdministrativeAreaLevel1Fields}
`;

export const findQuery: TypedDocumentNode<
  CommonFindAdministrativeAreaLevel1Query,
  CommonFindAdministrativeAreaLevel1QueryVariables
> = gql`
  query CommonFindAdministrativeAreaLevel1(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: commonFindAdministrativeAreaLevel1(query: $query, constraint: $constraint) {
      id
      ...CommonAdministrativeAreaLevel1Fields
    }
  }
  ${commonAdministrativeAreaLevel1Fields}
`;

export const createMutation: TypedDocumentNode<
  CommonCreateAdministrativeAreaLevel1Mutation,
  CommonCreateAdministrativeAreaLevel1MutationVariables
> = gql`
  mutation CommonCreateAdministrativeAreaLevel1(
    $payload: CommonCreateAdministrativeAreaLevel1Input!
  ) {
    commonCreateAdministrativeAreaLevel1(payload: $payload) {
      ...CommonAdministrativeAreaLevel1Fields
    }
  }
  ${commonAdministrativeAreaLevel1Fields}
`;

export const insertMutation: TypedDocumentNode<
  CommonCreateAdministrativeAreasLevel1Mutation,
  CommonCreateAdministrativeAreasLevel1MutationVariables
> = gql`
  mutation CommonCreateAdministrativeAreasLevel1(
    $payload: [CommonCreateAdministrativeAreaLevel1Input]!
  ) {
    commonCreateAdministrativeAreasLevel1(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  CommonUpdateAdministrativeAreaLevel1ByIdMutation,
  CommonUpdateAdministrativeAreaLevel1ByIdMutationVariables
> = gql`
  mutation CommonUpdateAdministrativeAreaLevel1ById(
    $payload: CommonUpdateAdministrativeAreaLevel1ByIdInput!
    $constraint: QueryStatementInput
  ) {
    commonUpdateAdministrativeAreaLevel1ById(payload: $payload, constraint: $constraint) {
      ...CommonAdministrativeAreaLevel1Fields
    }
  }
  ${commonAdministrativeAreaLevel1Fields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  CommonDeleteAdministrativeAreaLevel1ByIdMutation,
  CommonDeleteAdministrativeAreaLevel1ByIdMutationVariables
> = gql`
  mutation CommonDeleteAdministrativeAreaLevel1ById($id: ID!, $constraint: QueryStatementInput) {
    commonDeleteAdministrativeAreaLevel1ById(id: $id, constraint: $constraint) {
      ...CommonAdministrativeAreaLevel1Fields
    }
  }
  ${commonAdministrativeAreaLevel1Fields}
`;
