/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  IamCreateUserMutation,
  IamCreateUserMutationVariables,
  IamCreateUsersMutation,
  IamCreateUsersMutationVariables,
  IamDeleteUserByIdMutation,
  IamDeleteUserByIdMutationVariables,
  IamDeleteUsersMutation,
  IamDeleteUsersMutationVariables,
  IamFindUserByIdQuery,
  IamFindUserByIdQueryVariables,
  IamFindUserQuery,
  IamFindUserQueryVariables,
  IamForgotPasswordUserMutation,
  IamForgotPasswordUserMutationVariables,
  IamGetUsersQuery,
  IamGetUsersQueryVariables,
  IamPaginateUsersQuery,
  IamPaginateUsersQueryVariables,
  IamResetPasswordUserMutation,
  IamResetPasswordUserMutationVariables,
  IamUpdateUserByIdMutation,
  IamUpdateUserByIdMutationVariables,
  IamUpdateUsersMutation,
  IamUpdateUsersMutationVariables,
  IamUserFieldsFragment,
} from '@src/src/app/aurora.types';

export const iamUserFields: TypedDocumentNode<IamUserFieldsFragment, unknown> =
  gql`
    fragment IamUserFields on IamUser {
      rowId
      accountId
      account {
        id
        rowId
        type
        code
        email
        username
        isActive
        tags
        scopes
        dApplicationCodes
        dPermissions
        dTenants
        meta
      }
      name
      surname
      avatar
      mobile
      langId
      isTwoFactorAuthenticationEnabled
      twoFactorAuthenticationSecret
      rememberToken
      meta
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  IamPaginateUsersQuery,
  IamPaginateUsersQueryVariables
> = gql`
  query IamPaginateUsers(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: iamPaginateUsers(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  IamGetUsersQuery,
  IamGetUsersQueryVariables
> = gql`
  query IamGetUsers(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: iamGetUsers(query: $query, constraint: $constraint) {
      id
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

export const findByIdQuery: TypedDocumentNode<
  IamFindUserByIdQuery,
  IamFindUserByIdQueryVariables
> = gql`
  query IamFindUserById($id: ID, $constraint: QueryStatementInput) {
    object: iamFindUserById(id: $id, constraint: $constraint) {
      id
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

export const findQuery: TypedDocumentNode<
  IamFindUserQuery,
  IamFindUserQueryVariables
> = gql`
  query IamFindUser(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: iamFindUser(query: $query, constraint: $constraint) {
      id
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

export const createMutation: TypedDocumentNode<
  IamCreateUserMutation,
  IamCreateUserMutationVariables
> = gql`
  mutation IamCreateUser($payload: IamCreateUserInput!) {
    iamCreateUser(payload: $payload) {
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

export const insertMutation: TypedDocumentNode<
  IamCreateUsersMutation,
  IamCreateUsersMutationVariables
> = gql`
  mutation IamCreateUsers($payload: [IamCreateUserInput]!) {
    iamCreateUsers(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  IamUpdateUserByIdMutation,
  IamUpdateUserByIdMutationVariables
> = gql`
  mutation IamUpdateUserById(
    $payload: IamUpdateUserByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateUserById(payload: $payload, constraint: $constraint) {
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

export const updateMutation: TypedDocumentNode<
  IamUpdateUsersMutation,
  IamUpdateUsersMutationVariables
> = gql`
  mutation IamUpdateUsers(
    $payload: IamUpdateUsersInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateUsers(payload: $payload, query: $query, constraint: $constraint) {
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  IamDeleteUserByIdMutation,
  IamDeleteUserByIdMutationVariables
> = gql`
  mutation IamDeleteUserById($id: ID!, $constraint: QueryStatementInput) {
    iamDeleteUserById(id: $id, constraint: $constraint) {
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

export const deleteMutation: TypedDocumentNode<
  IamDeleteUsersMutation,
  IamDeleteUsersMutationVariables
> = gql`
  mutation IamDeleteUsers(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamDeleteUsers(query: $query, constraint: $constraint) {
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

// Mutation additionalApis
export const forgotPasswordUserMutation: TypedDocumentNode<
  IamForgotPasswordUserMutation,
  IamForgotPasswordUserMutationVariables
> = gql`
  mutation IamForgotPasswordUser(
    $payload: IamUpdateUserByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamForgotPasswordUser(payload: $payload, constraint: $constraint)
  }
`;

export const resetPasswordUserMutation: TypedDocumentNode<
  IamResetPasswordUserMutation,
  IamResetPasswordUserMutationVariables
> = gql`
  mutation IamResetPasswordUser(
    $payload: IamUpdateUserByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamResetPasswordUser(payload: $payload, constraint: $constraint)
  }
`;
