/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity-extraction-field.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateLegalEntityExtractionFieldMutation,
  type BusinessPartnerPortalCreateLegalEntityExtractionFieldMutationVariables,
  type BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdMutation,
  type BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdMutationVariables,
  type BusinessPartnerPortalFindLegalEntityExtractionFieldByIdQuery,
  type BusinessPartnerPortalFindLegalEntityExtractionFieldByIdQueryVariables,
  type BusinessPartnerPortalFindLegalEntityExtractionFieldQuery,
  type BusinessPartnerPortalFindLegalEntityExtractionFieldQueryVariables,
  type BusinessPartnerPortalGetLegalEntityExtractionFieldsQuery,
  type BusinessPartnerPortalGetLegalEntityExtractionFieldsQueryVariables,
  type BusinessPartnerPortalLegalEntityExtractionFieldFieldsFragment,
  type BusinessPartnerPortalPaginateLegalEntityExtractionFieldsQuery,
  type BusinessPartnerPortalPaginateLegalEntityExtractionFieldsQueryVariables,
  type BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdMutation,
  type BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdMutationVariables,
  type BusinessPartnerPortalUpdateLegalEntityExtractionFieldsMutation,
  type BusinessPartnerPortalUpdateLegalEntityExtractionFieldsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalLegalEntityExtractionFieldFields: TypedDocumentNode<
  BusinessPartnerPortalLegalEntityExtractionFieldFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalLegalEntityExtractionFieldFields on BusinessPartnerPortalLegalEntityExtractionField {
    rowId
    legalEntityId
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
  BusinessPartnerPortalPaginateLegalEntityExtractionFieldsQuery,
  BusinessPartnerPortalPaginateLegalEntityExtractionFieldsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateLegalEntityExtractionFields(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateLegalEntityExtractionFields(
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
  BusinessPartnerPortalGetLegalEntityExtractionFieldsQuery,
  BusinessPartnerPortalGetLegalEntityExtractionFieldsQueryVariables
> = gql`
  query BusinessPartnerPortalGetLegalEntityExtractionFields(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetLegalEntityExtractionFields(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalLegalEntityExtractionFieldFields
    }
  }
  ${businessPartnerPortalLegalEntityExtractionFieldFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindLegalEntityExtractionFieldByIdQuery,
  BusinessPartnerPortalFindLegalEntityExtractionFieldByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindLegalEntityExtractionFieldById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindLegalEntityExtractionFieldById(
      id: $id
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalLegalEntityExtractionFieldFields
    }
  }
  ${businessPartnerPortalLegalEntityExtractionFieldFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindLegalEntityExtractionFieldQuery,
  BusinessPartnerPortalFindLegalEntityExtractionFieldQueryVariables
> = gql`
  query BusinessPartnerPortalFindLegalEntityExtractionField(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindLegalEntityExtractionField(
      query: $query
      constraint: $constraint
    ) {
      id
      ...BusinessPartnerPortalLegalEntityExtractionFieldFields
    }
  }
  ${businessPartnerPortalLegalEntityExtractionFieldFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateLegalEntityExtractionFieldMutation,
  BusinessPartnerPortalCreateLegalEntityExtractionFieldMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateLegalEntityExtractionField(
    $payload: BusinessPartnerPortalCreateLegalEntityExtractionFieldInput!
  ) {
    businessPartnerPortalCreateLegalEntityExtractionField(payload: $payload) {
      ...BusinessPartnerPortalLegalEntityExtractionFieldFields
    }
  }
  ${businessPartnerPortalLegalEntityExtractionFieldFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdMutation,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateLegalEntityExtractionFieldById(
    $payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateLegalEntityExtractionFieldById(
      payload: $payload
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalLegalEntityExtractionFieldFields
    }
  }
  ${businessPartnerPortalLegalEntityExtractionFieldFields}
`;

export const updateMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldsMutation,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldsMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateLegalEntityExtractionFields(
    $payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateLegalEntityExtractionFields(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalLegalEntityExtractionFieldFields
    }
  }
  ${businessPartnerPortalLegalEntityExtractionFieldFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdMutation,
  BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteLegalEntityExtractionFieldById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteLegalEntityExtractionFieldById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalLegalEntityExtractionFieldFields
    }
  }
  ${businessPartnerPortalLegalEntityExtractionFieldFields}
`;
