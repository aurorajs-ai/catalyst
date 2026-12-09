// Hand-authored — NOT @aurora-catalyst-generated. REST shape of the result of `get-secret-template`;
// the GraphQL twin is declared in ../graphql/tools-file-storage-connection.graphql.
import { ApiProperty } from '@nestjs/swagger';

export class ToolsFileStorageSecretTemplateDto {
  @ApiProperty({
    type: String,
    description:
      "JSON template of the provider's secret, whose unedited placeholders do not pass the provider's parser.",
  })
  template: string;
}
