import { gql } from 'apollo-angular';

export const usersFields = `
  id
  name
  email
  role
  isActive
  createdAt
`;

export const USERS_QUERY = gql`
  query Users($query: QueryStatement, $constraint: QueryStatement) {
    users: iamFindUsers(query: $query, constraint: $constraint) {
      ${usersFields}
    }
  }
`;

export const USER_BY_ID_QUERY = gql`
  query UserById($id: ID!, $constraint: QueryStatement) {
    user: iamFindUserById(id: $id, constraint: $constraint) {
      ${usersFields}
      updatedAt
    }
  }
`;

export const CREATE_USER_MUTATION = gql`
  mutation CreateUser($payload: IamCreateUserInput!) {
    iamCreateUser(payload: $payload) {
      id
    }
  }
`;

export const UPDATE_USER_MUTATION = gql`
  mutation UpdateUser($payload: IamUpdateUserInput!) {
    iamUpdateUser(payload: $payload) {
      id
    }
  }
`;

export const DELETE_USER_MUTATION = gql`
  mutation DeleteUser($id: ID!) {
    iamDeleteUserById(id: $id) {
      id
    }
  }
`;
