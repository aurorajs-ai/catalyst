/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalExtractionFieldFieldsFragment,
  type BusinessPartnerPortalFindExtractionFieldByIdQuery,
  type BusinessPartnerPortalFindExtractionFieldByIdQueryVariables,
  type BusinessPartnerPortalFindExtractionFieldQuery,
  type BusinessPartnerPortalFindExtractionFieldQueryVariables,
  type BusinessPartnerPortalGetExtractionFieldsQuery,
  type BusinessPartnerPortalGetExtractionFieldsQueryVariables,
  type BusinessPartnerPortalPaginateExtractionFieldsQuery,
  type BusinessPartnerPortalPaginateExtractionFieldsQueryVariables,
  type BusinessPartnerPortalUpdateExtractionFieldByIdMutation,
  type BusinessPartnerPortalUpdateExtractionFieldByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalExtractionFieldFields: TypedDocumentNode<
  BusinessPartnerPortalExtractionFieldFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalExtractionFieldFields on BusinessPartnerPortalExtractionField {
    rowId
    scope
    code
    origin
    context
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateExtractionFieldsQuery,
  BusinessPartnerPortalPaginateExtractionFieldsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateExtractionFields(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateExtractionFields(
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
  BusinessPartnerPortalGetExtractionFieldsQuery,
  BusinessPartnerPortalGetExtractionFieldsQueryVariables
> = gql`
  query BusinessPartnerPortalGetExtractionFields(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetExtractionFields(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalExtractionFieldFields
    }
  }
  ${businessPartnerPortalExtractionFieldFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindExtractionFieldByIdQuery,
  BusinessPartnerPortalFindExtractionFieldByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindExtractionFieldById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindExtractionFieldById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalExtractionFieldFields
    }
  }
  ${businessPartnerPortalExtractionFieldFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindExtractionFieldQuery,
  BusinessPartnerPortalFindExtractionFieldQueryVariables
> = gql`
  query BusinessPartnerPortalFindExtractionField(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindExtractionField(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalExtractionFieldFields
    }
  }
  ${businessPartnerPortalExtractionFieldFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateExtractionFieldByIdMutation,
  BusinessPartnerPortalUpdateExtractionFieldByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateExtractionFieldById(
    $payload: BusinessPartnerPortalUpdateExtractionFieldByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateExtractionFieldById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalExtractionFieldFields
    }
  }
  ${businessPartnerPortalExtractionFieldFields}
`;
