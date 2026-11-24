/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationSapPullRecordStatusEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class SapIntegrationSapPullRecordDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the record row. UUID v4 generated automatically. Primary key.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential auto-incremented identifier. Consumers process rows in ascending rowId so the newest extraction of a key lands last. Not exposed in external APIs.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Code of the business object this record belongs to, copied from the source at extraction time. Scalar, not a relation: the consumer knows the code, and deleting a source must not cascade over unprocessed rows. Consumers read the rows by this code and status.',
  })
  businessObjectCode: string;

  @ApiProperty({
    type: String,
    description:
      'Value of the key field of the source for this record. Example: the BusinessPartner number. Several rows may share it, one per extraction.',
  })
  sapKey: string;

  @ApiProperty({
    type: Object,
    description:
      'Raw OData record exactly as SAP returned it, with no mapping and no type conversion. It is a value stored as received, not a reference to another aggregate. The consumer is the anti-corruption layer that translates it.',
  })
  payload: any;

  @ApiProperty({
    enum: SapIntegrationSapPullRecordStatusEnum,
    description:
      'Single discriminator of the outcome of processing. PENDING: stored and waiting for the consumer. PROCESSED: the consumer handled it. FAILED: the consumer could not handle it and may retry while attempts stay below the source maxAttempts.',
  })
  status: SapIntegrationSapPullRecordStatusEnum;

  @ApiProperty({
    type: Number,
    description:
      'Number of failed processing attempts. Incremented by the consumer on each failure. A record is retryable while it is FAILED and attempts is below the source maxAttempts.',
  })
  attempts: number;

  @ApiProperty({
    type: String,
    description:
      'Message of the last processing failure written by the consumer. NULL when the record has never failed.',
  })
  errorMessage?: string;

  @ApiProperty({
    type: String,
    description:
      'Instant the consumer marked the record PROCESSED. The retention purge measures the age of a row from it. NULL while the record is PENDING or FAILED.',
  })
  processedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp of extraction: the moment the row was stored. Generated automatically.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp of the last status change written by the consumer.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of deletion. NULL for every live row. The retention purge removes rows physically.',
  })
  deletedAt?: string;
}
