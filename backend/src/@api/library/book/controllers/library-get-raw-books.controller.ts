/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBookDto } from '@api/library/book';
import { LibraryGetRawBooksHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[library] book')
@Controller('library/books/get-raw')
@Auth('library.book.get')
export class LibraryGetRawBooksController {
  constructor(private readonly handler: LibraryGetRawBooksHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get books according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [LibraryBookDto],
  })
  @ApiBody({ type: String })
  @ApiQuery({ name: 'query', type: String })
  async main(@Body('sql') sql?: string, @Timezone() timezone?: string) {
    return await this.handler.main(sql, {
      timezone,
    });
  }
}
