/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application-client.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class OAuthUpdateApplicationClientByIdDto {
  @ApiProperty({
    type: String,
    description: 'applicationId [input here api field description]',
    example: 'b2084ffc-d9b4-5588-a334-6a602d4cb4dc',
  })
  applicationId: string;

  @ApiProperty({
    type: String,
    description: 'clientId [input here api field description]',
    example: '589cf4d0-af83-5c3a-8683-3c162633d000',
  })
  clientId: string;
}
