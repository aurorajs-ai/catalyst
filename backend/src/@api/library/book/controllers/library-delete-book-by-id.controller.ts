/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBookDto } from '@api/library/book';
import { LibraryDeleteBookByIdHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[library] book')
@Controller('library/book/delete')
@Auth('library.book.delete')
export class LibraryDeleteBookByIdController {
  constructor(private readonly handler: LibraryDeleteBookByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete book by id' })
  @ApiOkResponse({ description: 'The record has been deleted successfully.', type: LibraryBookDto })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
