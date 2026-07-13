/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  name
  productionCenterId
  productionCenter {
    id
    rowId
    name
  }
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ProductionPlanningPaginateRooms(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateRooms(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ProductionPlanningGetRooms($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: productionPlanningGetRooms(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindRoomById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindRoomById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindRoom($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: productionPlanningFindRoom(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateRoom (
    $payload: ProductionPlanningCreateRoomInput!
  ) {
    productionPlanningCreateRoom (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateRooms($payload: [ProductionPlanningCreateRoomInput]!) {
    productionPlanningCreateRooms(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateRoomById (
    $payload: ProductionPlanningUpdateRoomByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateRoomById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateRooms (
    $payload: ProductionPlanningUpdateRoomsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateRooms (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteRoomById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteRoomById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteRooms (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteRooms (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
