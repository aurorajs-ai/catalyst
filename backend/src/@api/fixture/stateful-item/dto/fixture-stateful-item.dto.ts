/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { AutomationStateMachineStateDto } from '@api/automation/state-machine-state/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FixtureStatefulItemDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the fixture item. UUID v4 format, generated automatically on creation. Recorded as the `itemId` of its state machine history rows.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier. Used for internal ordering and as a stable reference in the e2e suite.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Free-text label of the item, set by the client. Carries no meaning: the fixture only needs something to create and list.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Free value set by the client that the rules engine fixture reads as a destination code (`RECORD_DESTINATIONS` by field `CHANNEL`). Absent on some items on purpose, to prove the `EXISTS` and `NOT_EXISTS` operators. Carries no business meaning.',
  })
  channel?: string;

  @ApiProperty({
    type: String,
    description:
      'Current state of the item, a cross-BC relation to automation/state-machine-state, declared without a foreign key constraint (a cross-BC persistence dependency goes through the generated relations only). readOnly: no generic create or update can write it. The create handler sets it through the state machine `enter` port and the transition operation moves it through the `transition` port, both inside the transaction that writes the history row.',
    example: 'c2442fef-6312-500c-a95d-e14fde523046',
  })
  stateId: string;

  @ApiProperty({
    type: () => AutomationStateMachineStateDto,
    description: 'AutomationStateMachineState [input here api field description]',
  })
  state?: WrapperType<AutomationStateMachineStateDto>;

  @ApiProperty({
    type: Number,
    description:
      'Positive whole quantity entered when an operator resolves the item through the `resolve` operation. NULL until then. readOnly: no generic create or update can write it; only `resolve` writes it, in the same transaction that moves the item to READY. Carries no business meaning beyond proving that a mobile process can submit structured data.',
  })
  quantity?: number;

  @ApiProperty({
    type: Object,
    description:
      'Descriptor of the photo attached when an operator resolves the item through the `resolve` operation, exactly as returned by the storage-account file-manager port (StorageAccountFileManagerFile). Always stored private. NULL until `resolve` runs. readOnly: no generic create or update can write it. url is persisted UNSIGNED and every read of the item replaces it with a short-lived signed URL, so no read returns the raw private reference.',
  })
  photo?: any;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the item was created. Automatically set by the system. Part of the audit trail.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Legacy soft delete timestamp kept for schema consistency. Deletes in this platform are physical and no code reads or writes this column.',
  })
  deletedAt?: string;
}
