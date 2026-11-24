/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateStateMachineTransitionRoleByIdDto {
  @ApiProperty({
    type: String,
    description: 'stateMachineTransitionId [input here api field description]',
    example: 'c37325cb-9692-5719-a927-9680054d1758',
  })
  stateMachineTransitionId: string;

  @ApiProperty({
    type: String,
    description: 'roleId [input here api field description]',
    example: '64d0ec38-5edc-50e7-b407-a7754a950c48',
  })
  roleId: string;
}
