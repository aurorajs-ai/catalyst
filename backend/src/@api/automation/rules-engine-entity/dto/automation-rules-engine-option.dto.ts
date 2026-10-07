import { ApiProperty } from '@nestjs/swagger';

/** One selectable value: the stored code and the text a person reads. Nothing else leaves. */
export class AutomationRulesEngineOptionDto {
  @ApiProperty({
    type: String,
    description: 'The code stored in a condition value or a parameter.',
  })
  code: string;

  @ApiProperty({ type: String, description: 'The text shown to a person for the code.' })
  label: string;
}
