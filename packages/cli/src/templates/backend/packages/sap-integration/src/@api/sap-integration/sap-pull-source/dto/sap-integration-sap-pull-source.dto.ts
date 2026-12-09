/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class SapIntegrationSapPullSourceDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier of the source. UUID v4 generated automatically. Primary key.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential auto-incremented identifier. Internal use: stable ordering of rows. Not exposed in external APIs.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Code of the business object, for example "BusinessPartner". It is the key consumers listen on (the end-of-cycle doorbell event carries it) and the entityType of the monitoring rows. One source per business object: the unique index rejects a second row with the same code.',
  })
  businessObjectCode: string;

  @ApiProperty({
    type: String,
    description:
      'Path segment of the OData service that exposes the entity set. Example: "API_BUSINESS_PARTNER". Appended to the SAP connection base URL.',
  })
  service: string;

  @ApiProperty({
    type: String,
    description: 'Name of the OData entity set to extract. Example: "A_BusinessPartner".',
  })
  entitySet: string;

  @ApiProperty({
    type: String,
    description:
      'Name of the property that is the entity key. Example: "BusinessPartner". It is the last $orderby tiebreaker of every pass, so it must be unique and never null. Its value is stored as sapKey in each extracted record.',
  })
  keyField: string;

  @ApiProperty({
    type: String,
    description:
      'Optional $expand in OData comma syntax. Example: "to_BusinessPartnerAddress,to_Supplier". NULL requests no expansion.',
  })
  expand?: string;

  @ApiProperty({
    type: String,
    description:
      'Optional $select in OData comma syntax. When set, the request selects these properties plus the key field and the four date and time fields, because the cycle cannot compute the watermark without them. NULL requests every property.',
  })
  select?: string;

  @ApiProperty({
    type: String,
    description:
      'Name of the property holding the creation date of a record. Example: "CreationDate". Pass B reads the records without change date ordered by it.',
  })
  creationDateField: string;

  @ApiProperty({
    type: String,
    description:
      'Name of the property holding the creation time of a record, paired with the creation date. Example: "CreationTime".',
  })
  creationTimeField: string;

  @ApiProperty({
    type: String,
    description:
      'Name of the property holding the last change date of a record. Example: "LastChangeDate". It is null for a record never modified, which is why the cycle reads two passes.',
  })
  changeDateField: string;

  @ApiProperty({
    type: String,
    description:
      'Name of the property holding the last change time of a record, paired with the change date. Example: "LastChangeTime".',
  })
  changeTimeField: string;

  @ApiProperty({
    type: Number,
    description:
      'Number of records requested per page ($top). A pass ends when a page returns fewer records than this value.',
  })
  pageSize: number;

  @ApiProperty({
    type: Number,
    description:
      'Minutes between two scheduled extraction cycles of this source. Changing it from the panel reschedules the job.',
  })
  intervalMinutes: number;

  @ApiProperty({
    type: Number,
    description:
      'Seconds subtracted from the watermark to build the lower bound of the first page of each pass, so records committed late in SAP are read again. Duplicates are absorbed by the idempotent consumer. Raise it above 3600 if SAP stamps change times in a local time zone with daylight saving.',
  })
  overlapSeconds: number;

  @ApiProperty({
    type: Number,
    description:
      'Maximum processing attempts of an extracted record. A record is retryable while it is FAILED and its attempts are below this value. Read by the consumer of the records, not by the extraction.',
  })
  maxAttempts: number;

  @ApiProperty({
    type: Number,
    description:
      'Days a PROCESSED record is kept after its processedAt before the extraction cycle purges it. PENDING and FAILED records are never purged.',
  })
  retentionDays: number;

  @ApiProperty({
    type: Boolean,
    description:
      'Only active sources get a scheduled extraction job. Defaults to false so a new source is reviewed before it starts, and so the first cycle (a full load when no watermark exists) is a deliberate act.',
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      "SAP-side calendar date of the newest change already stored by pass A (records with a change date). It is SAP's own wall-clock date, compared against SAP and never read as an Aurora instant. NULL together with watermarkTime means pass A never ran: its first cycle is a full load. Editable from the panel: rewinding it is the way to force a re-extraction.",
  })
  watermarkDate?: string;

  @ApiProperty({
    type: String,
    description:
      "SAP-side time of day, HH:MM:SS, paired with watermarkDate. It is a string on purpose: it is SAP's own wall-clock time and the schema has no time-of-day type. NULL together with watermarkDate means pass A never ran.",
  })
  watermarkTime?: string;

  @ApiProperty({
    type: String,
    description:
      "SAP-side calendar date of the newest creation already stored by pass B (records never modified). It is SAP's own wall-clock date, compared against SAP and never read as an Aurora instant. NULL together with creationWatermarkTime means pass B never ran: its first cycle is a full load. Editable from the panel: rewinding it is the way to force a re-extraction.",
  })
  creationWatermarkDate?: string;

  @ApiProperty({
    type: String,
    description:
      "SAP-side time of day, HH:MM:SS, paired with creationWatermarkDate. It is a string on purpose: it is SAP's own wall-clock time and the schema has no time-of-day type. NULL together with creationWatermarkDate means pass B never ran.",
  })
  creationWatermarkTime?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp of creation of the source. Generated automatically.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification. Updated when the operator edits the source or when a completed cycle advances the watermark.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp of deletion. NULL means the source is active in the catalog.',
  })
  deletedAt?: string;
}
