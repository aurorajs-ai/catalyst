/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBookDto, LibraryUpdateBookByIdDto } from '@api/library/book';
import { LibraryUpdateBookByIdHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[library] book')
@Controller('library/book/update')
@Auth('library.book.update')
export class LibraryUpdateBookByIdController {
  constructor(private readonly handler: LibraryUpdateBookByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update book by id' })
  @ApiOkResponse({ description: 'The record has been successfully updated.', type: LibraryBookDto })
  async main(
    @Body() payload: LibraryUpdateBookByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
