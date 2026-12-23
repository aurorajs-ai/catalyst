/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateAgentCaseByIdDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier of the test case. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Major version whose shape the input and the expected values follow.',
    example: '0c54772e-d143-51d3-92bc-195b44227bfc',
  })
  majorId?: string;

  @ApiProperty({
    type: String,
    description: 'Label a person reads to recognise the case in a battery result.',
  })
  name?: string;

  @ApiProperty({
    type: Object,
    description:
      'Complete input of the agent, when the case stores it fixed. Null when the case stores startingData.',
  })
  input?: any;

  @ApiProperty({
    type: Object,
    description:
      'Data from which the code of the consumer prepares the input each time a battery runs, so that the case follows its current sources. Null when the case stores a fixed input.',
  })
  startingData?: any;

  @ApiProperty({
    type: Object,
    description: 'Expected values in the output shape. A field that is absent is not checked.',
  })
  expectedValues?: any;

  @ApiProperty({
    type: String,
    description:
      'Run whose reviewed corrections produced the case. Null for a case written by hand or created by a consumer. Deleting the run deletes the case, because it copies the data of that run.',
    example: '9d2855ee-6482-556a-bdbe-a3a8ecdfe6a0',
  })
  runId?: string;
}
