/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdateBillingRunByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the billing run. UUID v4 format, generated automatically on creation.',
  })
  id: string;
}
