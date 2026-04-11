/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBookDto, LibraryUpdateBookByIdDto } from '@api/library/book';
import { LibraryUpsertBookHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[library] book')
@Controller('library/book/upsert')
@Auth('library.book.upsert')
export class LibraryUpsertBookController {
  constructor(private readonly handler: LibraryUpsertBookHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert book' })
  @ApiCreatedResponse({
    description: 'The record has been successfully upserted.',
    type: LibraryBookDto,
  })
  async main(
    @Body() payload: LibraryUpdateBookByIdDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
