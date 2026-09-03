/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerCustomerDto } from '@api/biller/customer';
import { BillerServiceServiceTypeEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerServiceDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the service. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the service, used for human-readable references andordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Source request identifier (`req_id`). The natural key that stops the same source requestfrom ever being loaded twice.',
  })
  requestId: string;

  @ApiProperty({
    type: String,
    description:
      'The customer this service is invoiced to, resolved by the import change against`customer.code`. The only foreign key this module declares — see `deviceCode` for why thedevice side is text instead.',
    example: 'adcb6314-b949-558f-a686-d0c8241ba371',
  })
  customerId: string;

  @ApiProperty({
    type: () => BillerCustomerDto,
    description: 'BillerCustomer [input here api field description]',
  })
  customer?: BillerCustomerDto;

  @ApiProperty({
    type: String,
    description:
      'Device code the service was consumed with, as free text — never a foreign key(design.md D3). The source `pan` column may be empty for an app-only customer or may name adevice absent from the device master; a foreign key would make the import reject rows theclient considers valid. Displayed as-is; a value matching no device is still a valid record.',
  })
  deviceCode?: string;

  @ApiProperty({
    enum: BillerServiceServiceTypeEnum,
    description:
      'ORA: regulated on-street parking. EESS: fuel station. REST: catering/restaurant. Drives howthe invoice detail groups and labels the line.',
  })
  serviceType: BillerServiceServiceTypeEnum;

  @ApiProperty({
    type: String,
    description:
      "Single instant combining the source's date (`fecha`) and time (`hora`) columns, so theinvoice detail can print day and time in separate columns from one stored value.",
  })
  occurredAt: string;

  @ApiProperty({
    type: Number,
    description: 'Amount charged for the service (`importe_servicio`), stored as delivered.',
  })
  amount: number;

  @ApiProperty({
    type: Number,
    description:
      'Discount applied to the service (`importe_descuento`), stored as delivered. Nullable: notevery service consumption carries a discount.',
  })
  discountAmount?: number;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the service record was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the service record. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded fromnormal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
