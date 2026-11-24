/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 */
import { IamAccountDto } from '@api/iam/account/index.js';
import { ReportingReportDto } from '@api/reporting/report/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ReportingReportFavoriteDto {
  @ApiProperty({
    type: String,
    description:
      'Foreign-key reference to the Report row being favorited. Composite PK with accountId.',
    example: 'b9c5637f-1b89-5896-9263-ce94fd170673',
  })
  reportId: string;

  @ApiProperty({
    type: () => ReportingReportDto,
    description: 'ReportingReport [input here api field description]',
  })
  report?: WrapperType<ReportingReportDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign-key reference to the IamAccount that owns this favorite.ALWAYS resolved from @CurrentAccount() — never accepted from client payload.BR-REPORT-FAVORITE: mirrors BR-HUB-APP-ACCOUNT-001.',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId: string;

  @ApiProperty({
    type: () => IamAccountDto,
    description: 'IamAccount [input here api field description]',
  })
  account?: WrapperType<IamAccountDto>;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether this account has favorited this report. Toggled by thetoggle-favorite operation (lazy upsert). Defaults to true on creationsince the first interaction is always a "star".',
  })
  isFavorite: boolean;
}
