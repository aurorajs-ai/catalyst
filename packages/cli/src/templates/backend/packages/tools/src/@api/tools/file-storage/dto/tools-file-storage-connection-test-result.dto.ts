// Hand-authored — NOT @aurora-catalyst-generated. REST shape of the result of the connection test
// of tools/file-storage; the GraphQL twin is declared in ../graphql/tools-file-storage-connection.graphql.
import { ApiProperty } from '@nestjs/swagger';

export class ToolsFileStorageConnectionTestResultDto {
  @ApiProperty({
    type: Boolean,
    description: 'True when the probe file was written through the same path a real write uses.',
  })
  success: boolean;

  @ApiProperty({
    type: String,
    required: false,
    nullable: true,
    description:
      'Why the test failed: a file storage port error code. Absent on success. Never carries secret, host key or provider text.',
  })
  errorCode?: string;
}
