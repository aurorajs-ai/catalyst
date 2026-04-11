/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBookDto, LibraryCreateBookDto } from '@api/library/book';
import { LibraryCreateBookHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[library] book')
@Controller('library/book/create')
@Auth('library.book.create')
export class LibraryCreateBookController {
  constructor(private readonly handler: LibraryCreateBookHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create book' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: LibraryBookDto,
  })
  async main(
    @Body() payload: LibraryCreateBookDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
