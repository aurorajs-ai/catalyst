/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerBillingCycleDto } from '@api/biller/billing-cycle';
import { BillerChargeDto } from '@api/biller/charge';
import { BillerDeviceDto } from '@api/biller/device';
import { BillerServiceDto } from '@api/biller/service';
import { BillerTransitDto } from '@api/biller/transit';
import { BillerCustomerStatusEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerCustomerDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the customer. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the customer, used for human-readable references and ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'CRM identifier for the customer (e.g. "C1".."C7" in the delivered dataset). The natural key every device, transit, service and charge is resolved against at import time; two customers cannot share it.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description: 'Given name, printed on the invoice header.',
  })
  name: string;

  @ApiProperty({
    type: String,
    description: 'Family name, printed on the invoice header alongside the given name.',
  })
  surname: string;

  @ApiProperty({
    type: String,
    description:
      "Fiscal identifier (NIF/CIF in the pilot's jurisdiction). Required by the invoice for legal compliance; nullable at the model level because the CRM sync that provides it runs independently of customer registration.",
  })
  taxId?: string;

  @ApiProperty({
    type: String,
    description: 'Postal address line, printed on the invoice header.',
  })
  address?: string;

  @ApiProperty({
    type: String,
    description:
      "Postal code of the customer's address. Format varies by jurisdiction, so it is stored as free text rather than validated against a fixed pattern.",
  })
  postalCode?: string;

  @ApiProperty({
    type: String,
    description: "City or locality of the customer's address, printed on the invoice header.",
  })
  city?: string;

  @ApiProperty({
    type: String,
    description:
      "Country of the customer's address. Absent from the delivered Excel extract; defaulted at import time until a real value is confirmed.",
  })
  country?: string;

  @ApiProperty({
    type: String,
    description:
      "Bank account number for SEPA direct debit. Kept as a plain varchar instead of the platform's secret type because the invoice header must print it masked except its last four digits and the SEPA remittance needs the full value; masking it would need a server-side exemption at both call sites. Trade-off accepted for anonymized proof-of-concept data: the value is returned in full to any client that can read a customer, and because generated device, transit, service and charge fragments expand the related customer, that includes anyone holding a read permission on those modules too.",
  })
  iban?: string;

  @ApiProperty({
    type: String,
    description:
      'The billing cycle this customer belongs to, resolved against the cycle master rather than stored as a free code. Mandatory — every customer belongs to exactly one cycle, so every customer is reachable by some run; a customer with no CRM cycle references `GENERAL`.',
    example: 'c79fea05-3dcc-5077-87fe-030faff5266d',
  })
  billingCycleId: string;

  @ApiProperty({
    type: () => BillerBillingCycleDto,
    description: 'BillerBillingCycle [input here api field description]',
  })
  billingCycle?: BillerBillingCycleDto;

  @ApiProperty({
    enum: BillerCustomerStatusEnum,
    description:
      'Subscription status. ACTIVE: currently invoiced. INACTIVE: deregistered, see `deregisteredAt`. Deregistering a customer never deletes it — the record and its devices, transits, services and charges remain fully readable.',
  })
  status: BillerCustomerStatusEnum;

  @ApiProperty({
    type: String,
    description: 'Date the customer was registered with the operator (CRM `Fecha_Alta_Cliente`).',
  })
  registeredAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Date the customer was deregistered (CRM `Fecha_Baja_Cliente`). Null while the customer is active; setting it does not delete or hide the customer or its history.',
  })
  deregisteredAt?: string;

  @ApiProperty({
    type: String,
    description: 'Contact e-mail address, used for invoice delivery and operator communication.',
  })
  email?: string;

  @ApiProperty({
    type: Boolean,
    description:
      "Demonstration-only utility with no production equivalent: when on, the billing engine deliberately fails this customer's run so the panel can demonstrate error handling. Defaults to off on every new customer and must be labelled in the panel as a demo control, never presented as a real billing state.",
  })
  isBillingFailureSimulated: boolean;

  @ApiProperty({
    type: () => [BillerDeviceDto],
    description:
      'Devices registered against this customer. Navigation only, managed from its own screen.',
  })
  devices?: BillerDeviceDto[];

  @ApiProperty({
    type: () => [BillerTransitDto],
    description:
      'Transits recorded against this customer. Navigation only, managed from its own screen.',
  })
  transits?: BillerTransitDto[];

  @ApiProperty({
    type: () => [BillerServiceDto],
    description:
      'One-off services consumed by this customer. Navigation only, managed from its own screen.',
  })
  services?: BillerServiceDto[];

  @ApiProperty({
    type: () => [BillerChargeDto],
    description:
      'One-off charges issued against this customer. Navigation only, managed from its own screen.',
  })
  charges?: BillerChargeDto[];

  @ApiProperty({
    type: String,
    description: 'Timestamp when the customer record was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the customer record. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
