/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateSpecialSituationMutation,
  type GapFinderCreateSpecialSituationMutationVariables,
  type GapFinderCreateSpecialSituationsMutation,
  type GapFinderCreateSpecialSituationsMutationVariables,
  type GapFinderDeleteSpecialSituationByIdMutation,
  type GapFinderDeleteSpecialSituationByIdMutationVariables,
  type GapFinderDeleteSpecialSituationsMutation,
  type GapFinderDeleteSpecialSituationsMutationVariables,
  type GapFinderFindSpecialSituationByIdQuery,
  type GapFinderFindSpecialSituationByIdQueryVariables,
  type GapFinderFindSpecialSituationQuery,
  type GapFinderFindSpecialSituationQueryVariables,
  type GapFinderGetSpecialSituationsQuery,
  type GapFinderGetSpecialSituationsQueryVariables,
  type GapFinderPaginateSpecialSituationsQuery,
  type GapFinderPaginateSpecialSituationsQueryVariables,
  type GapFinderSpecialSituationFieldsFragment,
  type GapFinderUpdateSpecialSituationByIdMutation,
  type GapFinderUpdateSpecialSituationByIdMutationVariables,
  type GapFinderUpdateSpecialSituationsMutation,
  type GapFinderUpdateSpecialSituationsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderSpecialSituationFields: TypedDocumentNode<
  GapFinderSpecialSituationFieldsFragment,
  unknown
> = gql`
  fragment GapFinderSpecialSituationFields on GapFinderSpecialSituation {
    rowId
    companyId
    company {
      id
      rowId
      ticker
      name
      sector
      industry
      country
      cik
      isin
      fiscalYearEnd
      reportingCurrency
    }
    type
    detectedDate
    eventDate
    sourceUrl
    summary
    status
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateSpecialSituationsQuery,
  GapFinderPaginateSpecialSituationsQueryVariables
> = gql`
  query GapFinderPaginateSpecialSituations(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateSpecialSituations(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetSpecialSituationsQuery,
  GapFinderGetSpecialSituationsQueryVariables
> = gql`
  query GapFinderGetSpecialSituations(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetSpecialSituations(query: $query, constraint: $constraint) {
      id
      ...GapFinderSpecialSituationFields
    }
  }
  ${gapFinderSpecialSituationFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindSpecialSituationByIdQuery,
  GapFinderFindSpecialSituationByIdQueryVariables
> = gql`
  query GapFinderFindSpecialSituationById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindSpecialSituationById(id: $id, constraint: $constraint) {
      id
      ...GapFinderSpecialSituationFields
    }
  }
  ${gapFinderSpecialSituationFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindSpecialSituationQuery,
  GapFinderFindSpecialSituationQueryVariables
> = gql`
  query GapFinderFindSpecialSituation(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: gapFinderFindSpecialSituation(query: $query, constraint: $constraint) {
      id
      ...GapFinderSpecialSituationFields
    }
  }
  ${gapFinderSpecialSituationFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateSpecialSituationMutation,
  GapFinderCreateSpecialSituationMutationVariables
> = gql`
  mutation GapFinderCreateSpecialSituation($payload: GapFinderCreateSpecialSituationInput!) {
    gapFinderCreateSpecialSituation(payload: $payload) {
      ...GapFinderSpecialSituationFields
    }
  }
  ${gapFinderSpecialSituationFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateSpecialSituationsMutation,
  GapFinderCreateSpecialSituationsMutationVariables
> = gql`
  mutation GapFinderCreateSpecialSituations($payload: [GapFinderCreateSpecialSituationInput]!) {
    gapFinderCreateSpecialSituations(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateSpecialSituationByIdMutation,
  GapFinderUpdateSpecialSituationByIdMutationVariables
> = gql`
  mutation GapFinderUpdateSpecialSituationById(
    $payload: GapFinderUpdateSpecialSituationByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateSpecialSituationById(payload: $payload, constraint: $constraint) {
      ...GapFinderSpecialSituationFields
    }
  }
  ${gapFinderSpecialSituationFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateSpecialSituationsMutation,
  GapFinderUpdateSpecialSituationsMutationVariables
> = gql`
  mutation GapFinderUpdateSpecialSituations(
    $payload: GapFinderUpdateSpecialSituationsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateSpecialSituations(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderSpecialSituationFields
    }
  }
  ${gapFinderSpecialSituationFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteSpecialSituationByIdMutation,
  GapFinderDeleteSpecialSituationByIdMutationVariables
> = gql`
  mutation GapFinderDeleteSpecialSituationById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteSpecialSituationById(id: $id, constraint: $constraint) {
      ...GapFinderSpecialSituationFields
    }
  }
  ${gapFinderSpecialSituationFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteSpecialSituationsMutation,
  GapFinderDeleteSpecialSituationsMutationVariables
> = gql`
  mutation GapFinderDeleteSpecialSituations(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteSpecialSituations(query: $query, constraint: $constraint) {
      ...GapFinderSpecialSituationFields
    }
  }
  ${gapFinderSpecialSituationFields}
`;
