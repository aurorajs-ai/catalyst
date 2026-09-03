/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerCreatePromotionMutation,
  type BillerCreatePromotionMutationVariables,
  type BillerCreatePromotionsMutation,
  type BillerCreatePromotionsMutationVariables,
  type BillerDeletePromotionByIdMutation,
  type BillerDeletePromotionByIdMutationVariables,
  type BillerDeletePromotionsMutation,
  type BillerDeletePromotionsMutationVariables,
  type BillerFindPromotionByIdQuery,
  type BillerFindPromotionByIdQueryVariables,
  type BillerFindPromotionQuery,
  type BillerFindPromotionQueryVariables,
  type BillerGetPromotionsQuery,
  type BillerGetPromotionsQueryVariables,
  type BillerPaginatePromotionsQuery,
  type BillerPaginatePromotionsQueryVariables,
  type BillerPromotionFieldsFragment,
  type BillerUpdatePromotionByIdMutation,
  type BillerUpdatePromotionByIdMutationVariables,
  type BillerUpdatePromotionsMutation,
  type BillerUpdatePromotionsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerPromotionFields: TypedDocumentNode<BillerPromotionFieldsFragment, unknown> = gql`
  fragment BillerPromotionFields on BillerPromotion {
    rowId
    code
    deviceId
    device {
      id
      rowId
      code
      feeMode
      serialNumber
      licensePlate
      status
      deliveredAt
      deregisteredAt
      payPerUseFrom
      payPerUseTo
    }
    description
    scope
    ruleType
    ruleValue
    startsAt
    endsAt
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginatePromotionsQuery,
  BillerPaginatePromotionsQueryVariables
> = gql`
  query BillerPaginatePromotions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginatePromotions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BillerGetPromotionsQuery,
  BillerGetPromotionsQueryVariables
> = gql`
  query BillerGetPromotions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: billerGetPromotions(query: $query, constraint: $constraint) {
      id
      ...BillerPromotionFields
    }
  }
  ${billerPromotionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BillerFindPromotionByIdQuery,
  BillerFindPromotionByIdQueryVariables
> = gql`
  query BillerFindPromotionById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindPromotionById(id: $id, constraint: $constraint) {
      id
      ...BillerPromotionFields
    }
  }
  ${billerPromotionFields}
`;

export const findQuery: TypedDocumentNode<
  BillerFindPromotionQuery,
  BillerFindPromotionQueryVariables
> = gql`
  query BillerFindPromotion($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: billerFindPromotion(query: $query, constraint: $constraint) {
      id
      ...BillerPromotionFields
    }
  }
  ${billerPromotionFields}
`;

export const createMutation: TypedDocumentNode<
  BillerCreatePromotionMutation,
  BillerCreatePromotionMutationVariables
> = gql`
  mutation BillerCreatePromotion($payload: BillerCreatePromotionInput!) {
    billerCreatePromotion(payload: $payload) {
      ...BillerPromotionFields
    }
  }
  ${billerPromotionFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreatePromotionsMutation,
  BillerCreatePromotionsMutationVariables
> = gql`
  mutation BillerCreatePromotions($payload: [BillerCreatePromotionInput]!) {
    billerCreatePromotions(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdatePromotionByIdMutation,
  BillerUpdatePromotionByIdMutationVariables
> = gql`
  mutation BillerUpdatePromotionById(
    $payload: BillerUpdatePromotionByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdatePromotionById(payload: $payload, constraint: $constraint) {
      ...BillerPromotionFields
    }
  }
  ${billerPromotionFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdatePromotionsMutation,
  BillerUpdatePromotionsMutationVariables
> = gql`
  mutation BillerUpdatePromotions(
    $payload: BillerUpdatePromotionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdatePromotions(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerPromotionFields
    }
  }
  ${billerPromotionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeletePromotionByIdMutation,
  BillerDeletePromotionByIdMutationVariables
> = gql`
  mutation BillerDeletePromotionById($id: ID!, $constraint: QueryStatementInput) {
    billerDeletePromotionById(id: $id, constraint: $constraint) {
      ...BillerPromotionFields
    }
  }
  ${billerPromotionFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeletePromotionsMutation,
  BillerDeletePromotionsMutationVariables
> = gql`
  mutation BillerDeletePromotions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    billerDeletePromotions(query: $query, constraint: $constraint) {
      ...BillerPromotionFields
    }
  }
  ${billerPromotionFields}
`;
