/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateStudyRunMutation,
  type GapFinderCreateStudyRunMutationVariables,
  type GapFinderCreateStudyRunsMutation,
  type GapFinderCreateStudyRunsMutationVariables,
  type GapFinderDeleteStudyRunByIdMutation,
  type GapFinderDeleteStudyRunByIdMutationVariables,
  type GapFinderDeleteStudyRunsMutation,
  type GapFinderDeleteStudyRunsMutationVariables,
  type GapFinderFindStudyRunByIdQuery,
  type GapFinderFindStudyRunByIdQueryVariables,
  type GapFinderFindStudyRunQuery,
  type GapFinderFindStudyRunQueryVariables,
  type GapFinderGetStudyRunsQuery,
  type GapFinderGetStudyRunsQueryVariables,
  type GapFinderPaginateStudyRunsQuery,
  type GapFinderPaginateStudyRunsQueryVariables,
  type GapFinderStudyRunFieldsFragment,
  type GapFinderUpdateStudyRunByIdMutation,
  type GapFinderUpdateStudyRunByIdMutationVariables,
  type GapFinderUpdateStudyRunsMutation,
  type GapFinderUpdateStudyRunsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderStudyRunFields: TypedDocumentNode<GapFinderStudyRunFieldsFragment, unknown> =
  gql`
    fragment GapFinderStudyRunFields on GapFinderStudyRun {
      rowId
      ticker
      origin
      note
      status
      currentStep
      studyId
      study {
        id
        rowId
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
      }
      error
      startedAt
      finishedAt
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateStudyRunsQuery,
  GapFinderPaginateStudyRunsQueryVariables
> = gql`
  query GapFinderPaginateStudyRuns($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateStudyRuns(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetStudyRunsQuery,
  GapFinderGetStudyRunsQueryVariables
> = gql`
  query GapFinderGetStudyRuns($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetStudyRuns(query: $query, constraint: $constraint) {
      id
      ...GapFinderStudyRunFields
    }
  }
  ${gapFinderStudyRunFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindStudyRunByIdQuery,
  GapFinderFindStudyRunByIdQueryVariables
> = gql`
  query GapFinderFindStudyRunById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindStudyRunById(id: $id, constraint: $constraint) {
      id
      ...GapFinderStudyRunFields
    }
  }
  ${gapFinderStudyRunFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindStudyRunQuery,
  GapFinderFindStudyRunQueryVariables
> = gql`
  query GapFinderFindStudyRun($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindStudyRun(query: $query, constraint: $constraint) {
      id
      ...GapFinderStudyRunFields
    }
  }
  ${gapFinderStudyRunFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateStudyRunMutation,
  GapFinderCreateStudyRunMutationVariables
> = gql`
  mutation GapFinderCreateStudyRun($payload: GapFinderCreateStudyRunInput!) {
    gapFinderCreateStudyRun(payload: $payload) {
      ...GapFinderStudyRunFields
    }
  }
  ${gapFinderStudyRunFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateStudyRunsMutation,
  GapFinderCreateStudyRunsMutationVariables
> = gql`
  mutation GapFinderCreateStudyRuns($payload: [GapFinderCreateStudyRunInput]!) {
    gapFinderCreateStudyRuns(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateStudyRunByIdMutation,
  GapFinderUpdateStudyRunByIdMutationVariables
> = gql`
  mutation GapFinderUpdateStudyRunById(
    $payload: GapFinderUpdateStudyRunByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateStudyRunById(payload: $payload, constraint: $constraint) {
      ...GapFinderStudyRunFields
    }
  }
  ${gapFinderStudyRunFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateStudyRunsMutation,
  GapFinderUpdateStudyRunsMutationVariables
> = gql`
  mutation GapFinderUpdateStudyRuns(
    $payload: GapFinderUpdateStudyRunsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateStudyRuns(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderStudyRunFields
    }
  }
  ${gapFinderStudyRunFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteStudyRunByIdMutation,
  GapFinderDeleteStudyRunByIdMutationVariables
> = gql`
  mutation GapFinderDeleteStudyRunById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteStudyRunById(id: $id, constraint: $constraint) {
      ...GapFinderStudyRunFields
    }
  }
  ${gapFinderStudyRunFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteStudyRunsMutation,
  GapFinderDeleteStudyRunsMutationVariables
> = gql`
  mutation GapFinderDeleteStudyRuns($query: QueryStatementInput, $constraint: QueryStatementInput) {
    gapFinderDeleteStudyRuns(query: $query, constraint: $constraint) {
      ...GapFinderStudyRunFields
    }
  }
  ${gapFinderStudyRunFields}
`;
