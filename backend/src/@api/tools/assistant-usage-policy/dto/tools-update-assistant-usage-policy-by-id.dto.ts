/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateAssistantUsagePolicyByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the usage policy. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Role this policy applies to. Unique: a role has at most one policy, so the limit that applies to it is never ambiguous. Real foreign key with ON DELETE CASCADE: deleting the role deletes its policy. Possible only because `iam` is always installed together with `tools`.',
    example: '64d0ec38-5edc-50e7-b407-a7754a950c48',
  })
  roleId?: string;

  @ApiProperty({
    type: Number,
    description:
      'Maximum number of tokens (input plus output) that one account holding the role may spend on the assistant in a calendar month (UTC). A non-negative integer: 0 means accounts that hold only this role cannot use the assistant. Accounts holding several roles with policies get the highest limit among them.',
  })
  monthlyTokenLimit?: number;
}
