/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  name
  equipmentId
  equipment {
    id
    rowId
    name
    processes {
      id
      rowId
      name
      isWeightRequired
      isEquipmentRequired
    }
    type
  }
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ProductionPlanningPaginateEquipmentFormats(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateEquipmentFormats(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ProductionPlanningGetEquipmentFormats(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetEquipmentFormats(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindEquipmentFormatById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindEquipmentFormatById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindEquipmentFormat(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindEquipmentFormat(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateEquipmentFormat (
    $payload: ProductionPlanningCreateEquipmentFormatInput!
  ) {
    productionPlanningCreateEquipmentFormat (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateEquipmentFormats(
    $payload: [ProductionPlanningCreateEquipmentFormatInput]!
  ) {
    productionPlanningCreateEquipmentFormats(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateEquipmentFormatById (
    $payload: ProductionPlanningUpdateEquipmentFormatByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateEquipmentFormatById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateEquipmentFormats (
    $payload: ProductionPlanningUpdateEquipmentFormatsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateEquipmentFormats (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteEquipmentFormatById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteEquipmentFormatById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteEquipmentFormats (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteEquipmentFormats (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
