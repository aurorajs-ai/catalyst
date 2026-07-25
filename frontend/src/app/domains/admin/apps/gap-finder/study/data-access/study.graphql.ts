/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateStudiesMutation,
  type GapFinderCreateStudiesMutationVariables,
  type GapFinderCreateStudyMutation,
  type GapFinderCreateStudyMutationVariables,
  type GapFinderDeleteStudiesMutation,
  type GapFinderDeleteStudiesMutationVariables,
  type GapFinderDeleteStudyByIdMutation,
  type GapFinderDeleteStudyByIdMutationVariables,
  type GapFinderFindStudyByIdQuery,
  type GapFinderFindStudyByIdQueryVariables,
  type GapFinderFindStudyQuery,
  type GapFinderFindStudyQueryVariables,
  type GapFinderGetStudiesQuery,
  type GapFinderGetStudiesQueryVariables,
  type GapFinderPaginateStudiesQuery,
  type GapFinderPaginateStudiesQueryVariables,
  type GapFinderStudyFieldsFragment,
  type GapFinderUpdateStudiesMutation,
  type GapFinderUpdateStudiesMutationVariables,
  type GapFinderUpdateStudyByIdMutation,
  type GapFinderUpdateStudyByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderStudyFields: TypedDocumentNode<GapFinderStudyFieldsFragment, unknown> = gql`
  fragment GapFinderStudyFields on GapFinderStudy {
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
    studyDate
    price
    marketCap
    enterpriseValue
    peTtm
    peFwd
    evEbitda
    evSales
    pFcf
    peg
    fcfYield
    netDebtEbitda
    debtEquity
    interestCoverage
    peerMedianPeFwd
    peerMedianEvEbitda
    peerMedianNetDebtEbitda
    sectorAvgPe
    marketAvgPe
    marketSentimentPct
    sectorSentimentPct
    assetSentimentPct
    sentimentContext
    compositeScore
    verdict
    fairValueLow
    fairValueBase
    fairValueHigh
    upsideBasePct
    thesisSummary
    sectorOutlook
    fullReport
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateStudiesQuery,
  GapFinderPaginateStudiesQueryVariables
> = gql`
  query GapFinderPaginateStudies($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateStudies(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetStudiesQuery,
  GapFinderGetStudiesQueryVariables
> = gql`
  query GapFinderGetStudies($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetStudies(query: $query, constraint: $constraint) {
      id
      ...GapFinderStudyFields
    }
  }
  ${gapFinderStudyFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindStudyByIdQuery,
  GapFinderFindStudyByIdQueryVariables
> = gql`
  query GapFinderFindStudyById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindStudyById(id: $id, constraint: $constraint) {
      id
      ...GapFinderStudyFields
    }
  }
  ${gapFinderStudyFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindStudyQuery,
  GapFinderFindStudyQueryVariables
> = gql`
  query GapFinderFindStudy($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindStudy(query: $query, constraint: $constraint) {
      id
      ...GapFinderStudyFields
    }
  }
  ${gapFinderStudyFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateStudyMutation,
  GapFinderCreateStudyMutationVariables
> = gql`
  mutation GapFinderCreateStudy($payload: GapFinderCreateStudyInput!) {
    gapFinderCreateStudy(payload: $payload) {
      ...GapFinderStudyFields
    }
  }
  ${gapFinderStudyFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateStudiesMutation,
  GapFinderCreateStudiesMutationVariables
> = gql`
  mutation GapFinderCreateStudies($payload: [GapFinderCreateStudyInput]!) {
    gapFinderCreateStudies(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateStudyByIdMutation,
  GapFinderUpdateStudyByIdMutationVariables
> = gql`
  mutation GapFinderUpdateStudyById(
    $payload: GapFinderUpdateStudyByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateStudyById(payload: $payload, constraint: $constraint) {
      ...GapFinderStudyFields
    }
  }
  ${gapFinderStudyFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateStudiesMutation,
  GapFinderUpdateStudiesMutationVariables
> = gql`
  mutation GapFinderUpdateStudies(
    $payload: GapFinderUpdateStudiesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateStudies(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderStudyFields
    }
  }
  ${gapFinderStudyFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteStudyByIdMutation,
  GapFinderDeleteStudyByIdMutationVariables
> = gql`
  mutation GapFinderDeleteStudyById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteStudyById(id: $id, constraint: $constraint) {
      ...GapFinderStudyFields
    }
  }
  ${gapFinderStudyFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteStudiesMutation,
  GapFinderDeleteStudiesMutationVariables
> = gql`
  mutation GapFinderDeleteStudies($query: QueryStatementInput, $constraint: QueryStatementInput) {
    gapFinderDeleteStudies(query: $query, constraint: $constraint) {
      ...GapFinderStudyFields
    }
  }
  ${gapFinderStudyFields}
`;
