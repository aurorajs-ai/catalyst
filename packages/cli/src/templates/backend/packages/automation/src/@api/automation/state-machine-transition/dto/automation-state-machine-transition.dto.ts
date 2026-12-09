/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationStateMachineMachineDto } from '@api/automation/state-machine-machine/index.js';
import { AutomationStateMachineStateDto } from '@api/automation/state-machine-state/index.js';
import { IamRoleDto } from '@api/iam/role/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationStateMachineTransitionDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the transition. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all transition records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the state machine this transition belongs to. Fixed at creation (createOnly). Both the from and the to state must belong to this machine.',
    example: 'cf3e5c96-8c82-5ced-ac42-7f737b2ab29b',
  })
  machineId: string;

  @ApiProperty({
    type: () => AutomationStateMachineMachineDto,
    description: 'AutomationStateMachineMachine [input here api field description]',
  })
  machine?: WrapperType<AutomationStateMachineMachineDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the state the edge leaves. Combined with toStateId and isAutomatic, forms the unique constraint that keeps each edge a single row per mode. A state referenced by a transition cannot be deleted until the transition is removed.',
    example: '5029c0f5-fb39-52ae-a09e-ba58224c75a1',
  })
  fromStateId: string;

  @ApiProperty({
    type: () => AutomationStateMachineStateDto,
    description: 'AutomationStateMachineState [input here api field description]',
  })
  fromState?: WrapperType<AutomationStateMachineStateDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the state the edge enters. A non-initial state with no row targeting it is unreachable by construction.',
    example: 'ba8fd5c1-4ded-5335-912e-7155ec9499df',
  })
  toStateId: string;

  @ApiProperty({
    type: () => AutomationStateMachineStateDto,
    description: 'AutomationStateMachineState [input here api field description]',
  })
  toState?: WrapperType<AutomationStateMachineStateDto>;

  @ApiProperty({
    type: Boolean,
    description:
      "Mode of the edge. False: manual, executable only by an account holding one of the authorized roles. True: automatic, executed by the consumer's own jobs, ignores roles and records no account in the history.",
  })
  isAutomatic: boolean;

  @ApiProperty({
    type: () => [IamRoleDto],
    description:
      'Many-to-many relationship defining the iam roles authorized to run this transition manually. Managed through the automation_state_machine_transition_role pivot table. An empty set on a manual edge means nobody can run it (fail-closed); an automatic edge never reads it. A role deleted from iam leaves an orphan pivot row that authorizes nobody.',
  })
  roles?: WrapperType<IamRoleDto>[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the transition was created. Automatically set by the system. Part of the audit trail.',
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
