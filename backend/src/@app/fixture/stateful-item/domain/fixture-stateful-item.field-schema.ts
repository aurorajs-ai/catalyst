/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { AutomationStateMachineStateFieldSchema } from '@app/automation/state-machine-state/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FixtureStatefulItem, derived from blueprint/fixture/stateful-item.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FixtureStatefulItemFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
    description:
      'Unique identifier for the fixture item. UUID v4 format, generated automatically on creation. Recorded as the `itemId` of its state machine history rows.\n',
  },
  {
    name: 'rowId',
    type: 'bigint',
    nullable: false,
    description:
      'Auto-incrementing sequential identifier. Used for internal ordering and as a stable reference in the e2e suite.\n',
    readOnly: true,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
    description:
      'Free-text label of the item, set by the client. Carries no meaning: the fixture only needs something to create and list.\n',
  },
  {
    name: 'channel',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
    description:
      'Free value set by the client that the rules engine fixture reads as a destination code (`RECORD_DESTINATIONS` by field `CHANNEL`). Absent on some items on purpose, to prove the `EXISTS` and `NOT_EXISTS` operators. Carries no business meaning.\n',
  },
  {
    name: 'stateId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    description:
      'Current state of the item, a cross-BC relation to automation/state-machine-state, declared without a foreign key constraint (a cross-BC persistence dependency goes through the generated relations only). readOnly: no generic create or update can write it. The create handler sets it through the state machine `enter` port and the transition operation moves it through the `transition` port, both inside the transaction that writes the history row.\n',
    readOnly: true,
  },
  {
    name: 'state',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationStateMachineStateFieldSchema,
  },
  {
    name: 'createdAt',
    type: 'dateTime',
    nullable: true,
    description:
      'Timestamp when the item was created. Automatically set by the system. Part of the audit trail.\n',
  },
  {
    name: 'updatedAt',
    type: 'dateTime',
    nullable: true,
    description:
      'Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail.\n',
  },
  {
    name: 'deletedAt',
    type: 'dateTime',
    nullable: true,
    description:
      'Legacy soft delete timestamp kept for schema consistency. Deletes in this platform are physical and no code reads or writes this column.\n',
  },
];

/**
 * MCP module entry of FixtureStatefulItem (`hasMcp: true`): what the MCP server cannot read from the field schema.
 * Registered beside the field schema in the composition (`projectMcpModules` / `auroraMcpModules`).
 */
export const FixtureStatefulItemMcpModule = {
  aggregateName: 'FixtureStatefulItem',
  description:
    'Fixture aggregate proving the `automation` configurable state machine end to end: it registers its machine at boot, enters new items at the initial state and moves them only through the transition operation. Exists only to exercise framework capabilities (see blueprint/fixture/CONTEXT.md); carries no business logic and nothing else in the system depends on it.\n',
  id: 'fixture/stateful-item',
  paginateOperation: 'fixturePaginateStatefulItems',
  permission: 'fixture.statefulItem.get',
};
