/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBookDto, LibraryUpdateBooksDto } from '@api/library/book';
import { LibraryUpdateBooksHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[library] book')
@Controller('library/books/update')
@Auth('library.book.update')
export class LibraryUpdateBooksController {
  constructor(private readonly handler: LibraryUpdateBooksHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update books' })
  @ApiOkResponse({ description: 'The record has been successfully updated.', type: LibraryBookDto })
  async main(
    @Body('payload') payload: LibraryUpdateBooksDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
