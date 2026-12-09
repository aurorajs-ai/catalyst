/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionDto } from '@api/automation/state-machine-transition/index.js';
import { IamRoleDto } from '@api/iam/role/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationStateMachineTransitionRoleDto {
  @ApiProperty({
    type: String,
    description: 'stateMachineTransitionId [input here api field description]',
    example: 'c37325cb-9692-5719-a927-9680054d1758',
  })
  stateMachineTransitionId: string;

  @ApiProperty({
    type: () => AutomationStateMachineTransitionDto,
    description: 'AutomationStateMachineTransition [input here api field description]',
  })
  stateMachineTransition?: WrapperType<AutomationStateMachineTransitionDto>;

  @ApiProperty({
    type: String,
    description: 'roleId [input here api field description]',
    example: '64d0ec38-5edc-50e7-b407-a7754a950c48',
  })
  roleId: string;

  @ApiProperty({
    type: () => IamRoleDto,
    description: 'IamRole [input here api field description]',
  })
  role?: WrapperType<IamRoleDto>;
}
