/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsCreateDraftAgentVersionDto {
  @ApiProperty({ type: String, required: true, description: 'Identifier of the new draft' })
  id: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'Version whose content the draft copies',
  })
  sourceVersionId: string;
}
