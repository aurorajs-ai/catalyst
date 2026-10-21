// Hand-authored — NOT @aurora-catalyst-generated. REST shape of the result of the
// `get-archiving-status` additionalApi; the GraphQL twin is declared in
// ../graphql/business-partner-portal-legal-entity-archiving.graphql.
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalArchivingStatusDto {
  @ApiProperty({
    type: Boolean,
    description:
      'True when the installation archives the invoices that the ERP confirmed. False when the archive adapter is the empty one of the product.',
  })
  isEnabled: boolean;
}
