/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBookDto } from '@api/library/book';
import { LibraryGetBooksHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[library] book')
@Controller('library/books/get')
@Auth('library.book.get')
export class LibraryGetBooksController {
  constructor(private readonly handler: LibraryGetBooksHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get books according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [LibraryBookDto],
  })
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
