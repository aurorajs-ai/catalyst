/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationCreateStateMachineTransitionDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the transition. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the state machine this transition belongs to. Fixed at creation (createOnly). Both the from and the to state must belong to this machine.',
    example: 'cf3e5c96-8c82-5ced-ac42-7f737b2ab29b',
  })
  machineId: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the state the edge leaves. Combined with toStateId and isAutomatic, forms the unique constraint that keeps each edge a single row per mode. A state referenced by a transition cannot be deleted until the transition is removed.',
    example: '5029c0f5-fb39-52ae-a09e-ba58224c75a1',
  })
  fromStateId: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the state the edge enters. A non-initial state with no row targeting it is unreachable by construction.',
    example: 'ba8fd5c1-4ded-5335-912e-7155ec9499df',
  })
  toStateId: string;

  @ApiProperty({
    type: Boolean,
    description:
      "Mode of the edge. False: manual, executable only by an account holding one of the authorized roles. True: automatic, executed by the consumer's own jobs, ignores roles and records no account in the history.",
  })
  isAutomatic: boolean;

  @ApiProperty({
    type: [String],
    description:
      'Many-to-many relationship defining the iam roles authorized to run this transition manually. Managed through the automation_state_machine_transition_role pivot table. An empty set on a manual edge means nobody can run it (fail-closed); an automatic edge never reads it. A role deleted from iam leaves an orphan pivot row that authorizes nobody.',
  })
  roleIds?: string[];
}
