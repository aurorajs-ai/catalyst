// TODO: uncomment when apollo-angular is installed
// import { gql } from 'apollo-angular';

export const USERS_QUERY = `
	query Users($query: QueryStatement, $constraint: QueryStatement) {
		users: iamFindUsers(query: $query, constraint: $constraint) {
			id
			name
			email
			role
			isActive
			createdAt
		}
	}
`;

export const USER_BY_ID_QUERY = `
	query UserById($id: ID!, $constraint: QueryStatement) {
		user: iamFindUserById(id: $id, constraint: $constraint) {
			id
			name
			email
			role
			isActive
			createdAt
			updatedAt
		}
	}
`;

export const CREATE_USER_MUTATION = `
	mutation CreateUser($payload: IamCreateUserInput!) {
		iamCreateUser(payload: $payload) {
			id
		}
	}
`;

export const UPDATE_USER_MUTATION = `
	mutation UpdateUser($payload: IamUpdateUserInput!) {
		iamUpdateUser(payload: $payload) {
			id
		}
	}
`;

export const DELETE_USER_MUTATION = `
	mutation DeleteUser($id: ID!) {
		iamDeleteUserById(id: $id) {
			id
		}
	}
`;
