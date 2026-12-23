/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateAgentActivationByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the activation record. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Version that was activated. It cannot be deleted while the record names it.',
    example: '90f631d2-cfb0-56f6-bc72-12a71a2af548',
  })
  versionId?: string;

  @ApiProperty({
    type: String,
    description:
      'Version that was active before and was retired by this activation. Null for the first activation of a major version.',
    example: '0a7029af-c04c-5eea-a6d8-2e7b1875edd2',
  })
  previousVersionId?: string;

  @ApiProperty({
    type: String,
    description:
      'Account that activated. A plain identifier with no relationship, so the record survives the account. Null when the system activated.',
  })
  accountId?: string;

  @ApiProperty({
    type: String,
    description:
      'Copy of the username of that account at the time. Null when the system activated.',
  })
  accountUsername?: string;

  @ApiProperty({
    type: String,
    description:
      'Battery the person relied on. Null when none compared the version. Restricted, so that neither the record loses this reference nor the battery disappears under it: deleting the draft a referenced battery tested is refused.',
    example: '4b598499-2d74-5c6a-b775-78582f41def0',
  })
  batteryRunId?: string;

  @ApiProperty({
    type: String,
    description:
      'Written reason, demanded when no battery compared the version with the active one or a field got worse. Null otherwise.',
  })
  reason?: string;
}
