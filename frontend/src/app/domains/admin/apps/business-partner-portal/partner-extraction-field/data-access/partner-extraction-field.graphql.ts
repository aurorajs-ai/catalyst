/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreatePartnerExtractionFieldMutation,
  type BusinessPartnerPortalCreatePartnerExtractionFieldMutationVariables,
  type BusinessPartnerPortalDeletePartnerExtractionFieldByIdMutation,
  type BusinessPartnerPortalDeletePartnerExtractionFieldByIdMutationVariables,
  type BusinessPartnerPortalFindPartnerExtractionFieldByIdQuery,
  type BusinessPartnerPortalFindPartnerExtractionFieldByIdQueryVariables,
  type BusinessPartnerPortalFindPartnerExtractionFieldQuery,
  type BusinessPartnerPortalFindPartnerExtractionFieldQueryVariables,
  type BusinessPartnerPortalGetPartnerExtractionFieldsQuery,
  type BusinessPartnerPortalGetPartnerExtractionFieldsQueryVariables,
  type BusinessPartnerPortalPaginatePartnerExtractionFieldsQuery,
  type BusinessPartnerPortalPaginatePartnerExtractionFieldsQueryVariables,
  type BusinessPartnerPortalPartnerExtractionFieldFieldsFragment,
  type BusinessPartnerPortalUpdatePartnerExtractionFieldByIdMutation,
  type BusinessPartnerPortalUpdatePartnerExtractionFieldByIdMutationVariables,
  type BusinessPartnerPortalUpdatePartnerExtractionFieldsMutation,
  type BusinessPartnerPortalUpdatePartnerExtractionFieldsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalPartnerExtractionFieldFields: TypedDocumentNode<
  BusinessPartnerPortalPartnerExtractionFieldFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalPartnerExtractionFieldFields on BusinessPartnerPortalPartnerExtractionField {
    rowId
    businessPartnerId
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
    extractionFieldId
    extractionField {
      id
      rowId
      scope
      code
      origin
      context
    }
    isRequired
    context
    admittedValues
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginatePartnerExtractionFieldsQuery,
  BusinessPartnerPortalPaginatePartnerExtractionFieldsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginatePartnerExtractionFields(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePartnerExtractionFields(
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
  BusinessPartnerPortalGetPartnerExtractionFieldsQuery,
  BusinessPartnerPortalGetPartnerExtractionFieldsQueryVariables
> = gql`
  query BusinessPartnerPortalGetPartnerExtractionFields(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetPartnerExtractionFields(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPartnerExtractionFieldFields
    }
  }
  ${businessPartnerPortalPartnerExtractionFieldFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPartnerExtractionFieldByIdQuery,
  BusinessPartnerPortalFindPartnerExtractionFieldByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindPartnerExtractionFieldById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPartnerExtractionFieldById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalPartnerExtractionFieldFields
    }
  }
  ${businessPartnerPortalPartnerExtractionFieldFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindPartnerExtractionFieldQuery,
  BusinessPartnerPortalFindPartnerExtractionFieldQueryVariables
> = gql`
  query BusinessPartnerPortalFindPartnerExtractionField(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindPartnerExtractionField(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalPartnerExtractionFieldFields
    }
  }
  ${businessPartnerPortalPartnerExtractionFieldFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreatePartnerExtractionFieldMutation,
  BusinessPartnerPortalCreatePartnerExtractionFieldMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreatePartnerExtractionField(
    $payload: BusinessPartnerPortalCreatePartnerExtractionFieldInput!
  ) {
    businessPartnerPortalCreatePartnerExtractionField(payload: $payload) {
      ...BusinessPartnerPortalPartnerExtractionFieldFields
    }
  }
  ${businessPartnerPortalPartnerExtractionFieldFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePartnerExtractionFieldByIdMutation,
  BusinessPartnerPortalUpdatePartnerExtractionFieldByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePartnerExtractionFieldById(
    $payload: BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePartnerExtractionFieldById(
      payload: $payload
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalPartnerExtractionFieldFields
    }
  }
  ${businessPartnerPortalPartnerExtractionFieldFields}
`;

export const updateMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdatePartnerExtractionFieldsMutation,
  BusinessPartnerPortalUpdatePartnerExtractionFieldsMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdatePartnerExtractionFields(
    $payload: BusinessPartnerPortalUpdatePartnerExtractionFieldsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdatePartnerExtractionFields(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalPartnerExtractionFieldFields
    }
  }
  ${businessPartnerPortalPartnerExtractionFieldFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeletePartnerExtractionFieldByIdMutation,
  BusinessPartnerPortalDeletePartnerExtractionFieldByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeletePartnerExtractionFieldById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeletePartnerExtractionFieldById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalPartnerExtractionFieldFields
    }
  }
  ${businessPartnerPortalPartnerExtractionFieldFields}
`;
