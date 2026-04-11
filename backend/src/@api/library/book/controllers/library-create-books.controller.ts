/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBookDto, LibraryCreateBookDto } from '@api/library/book';
import { LibraryCreateBooksHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[library] book')
@Controller('library/books/create')
@Auth('library.book.create')
export class LibraryCreateBooksController {
  constructor(private readonly handler: LibraryCreateBooksHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create books in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [LibraryBookDto],
  })
  @ApiBody({ type: [LibraryCreateBookDto] })
  async main(
    @Body() payload: LibraryCreateBookDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
