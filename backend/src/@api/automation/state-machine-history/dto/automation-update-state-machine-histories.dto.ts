/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateStateMachineHistoriesDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the history row. UUID v4 format, generated automatically on creation.',
  })
  id?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the state machine the item belongs to. Identifies which consuming entity the itemId refers to.',
    example: 'cf3e5c96-8c82-5ced-ac42-7f737b2ab29b',
  })
  machineId?: string;

  @ApiProperty({
    type: String,
    description:
      "Identifier of the consumer's row that entered or changed state. A soft reference: it points into the consumer's own table, which the machine cannot know, so it carries no relationship.",
  })
  itemId?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the state the item left. NULL on entry, when the item had no previous state. The foreign key keeps a state that appears in history from being deleted.',
    example: '5029c0f5-fb39-52ae-a09e-ba58224c75a1',
  })
  fromStateId?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the state the item entered. The foreign key keeps a state that appears in history from being deleted; to retire it, remove its incoming transitions.',
    example: 'ba8fd5c1-4ded-5335-912e-7155ec9499df',
  })
  toStateId?: string;

  @ApiProperty({
    type: String,
    description:
      'Identifier of the iam account that ran a manual transition. NULL on entry-by-system and on automatic transitions. Has a relationship to the iam account so the history can show who acted, but deliberately NO foreign key (avoidConstraint): history must survive the deletion of an account, and the relationship then resolves to null. Only the transition port writes it.',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Mode of the movement. False: manual (an account ran it). True: automatic (a consumer job ran it, no account recorded).',
  })
  isAutomatic?: boolean;
}
