/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomerStatusEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdateCustomerByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the customer. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'CRM identifier for the customer (e.g. "C1".."C7" in the delivered dataset). The natural keythe import change resolves every device, transit, service and charge against; two customerscannot share it.',
  })
  code?: string;

  @ApiProperty({
    type: String,
    description: 'Given name, printed on the invoice header.',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description: 'Family name, printed on the invoice header alongside the given name.',
  })
  surname?: string;

  @ApiProperty({
    type: String,
    description:
      "Fiscal identifier (NIF/CIF in the pilot's jurisdiction). Required by the invoice for legalcompliance; nullable at the model level because the CRM sync that provides it runsindependently of customer registration.",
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
      "Postal code of the customer's address. Format varies by jurisdiction, so it is stored asfree text rather than validated against a fixed pattern.",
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
      "Country of the customer's address. Absent from the delivered Excel extract; the importchange defaults it (assumption A3, design.md D18) until a real value is confirmed.",
  })
  country?: string;

  @ApiProperty({
    type: String,
    description:
      'Bank account for SEPA direct debit. Deliberately a plain varchar, not `type: secret`(design.md D4): the invoice header must print it masked except its last four digits and theSEPA remittance needs the full value, and a masked read would require a server-sideexemption for both. Accepted trade-off for anonymized PoC data — the field is readable infull by any holder of the customer read permission.',
  })
  iban?: string;

  @ApiProperty({
    type: String,
    description:
      'CRM billing-cycle code (e.g. "C01" for every row of the delivered dataset). Groups customersfor invoice-run scheduling in the later billing change; this module only stores it.',
  })
  billingCycle?: string;

  @ApiProperty({
    enum: BillerCustomerStatusEnum,
    description:
      'Subscription status. ACTIVE: currently invoiced. INACTIVE: deregistered, see`deregisteredAt`. Deregistering a customer never deletes it — the record and its devices,transits, services and charges remain fully readable.',
  })
  status?: BillerCustomerStatusEnum;

  @ApiProperty({
    type: String,
    description: 'Date the customer was registered with the operator (CRM `Fecha_Alta_Cliente`).',
  })
  registeredAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Date the customer was deregistered (CRM `Fecha_Baja_Cliente`). Null while the customer isactive; setting it does not delete or hide the customer or its history.',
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
      "Demonstration-only utility with no production equivalent (design.md proposal, business ruleBR-BILLER on `biller/customer`): when on, the billing engine deliberately fails thiscustomer's run so the panel can demonstrate error handling. Defaults to off on every newcustomer and must be labelled in the panel as a demo control, never presented as a realbilling state.",
  })
  isBillingFailureSimulated?: boolean;
}
