/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  executedAt
  status
  attemptNumber
  payload
  response
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query LacremPaginateShipments($query: QueryStatement, $constraint: QueryStatement) {
    pagination: lacremPaginateShipments(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query LacremGetShipments($query: QueryStatement, $constraint: QueryStatement) {
    objects: lacremGetShipments(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query LacremFindShipmentById($id: ID, $constraint: QueryStatement) {
    object: lacremFindShipmentById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query LacremFindShipment($query: QueryStatement, $constraint: QueryStatement) {
    object: lacremFindShipment(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation LacremCreateShipment (
    $payload: LacremCreateShipmentInput!
  ) {
    lacremCreateShipment (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation LacremCreateShipments($payload: [LacremCreateShipmentInput]!) {
    lacremCreateShipments(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation LacremUpdateShipmentById (
    $payload: LacremUpdateShipmentByIdInput!
    $constraint: QueryStatement
  ) {
    lacremUpdateShipmentById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation LacremUpdateShipments (
    $payload: LacremUpdateShipmentsInput!
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    lacremUpdateShipments (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation LacremDeleteShipmentById (
    $id: ID!
    $constraint: QueryStatement
  ) {
    lacremDeleteShipmentById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation LacremDeleteShipments (
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    lacremDeleteShipments (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
