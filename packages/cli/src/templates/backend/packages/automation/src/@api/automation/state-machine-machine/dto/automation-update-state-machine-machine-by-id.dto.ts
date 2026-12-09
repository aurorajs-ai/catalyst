/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateStateMachineMachineByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the state machine. UUID v4 format, generated automatically on creation. Referenced by categories, states, transitions and history rows.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      "Human-readable name of the machine shown in the admin screens. Seeded by the consumer's registration and freely editable afterwards: once the row exists the registration never overwrites it.",
  })
  label?: string;
}
