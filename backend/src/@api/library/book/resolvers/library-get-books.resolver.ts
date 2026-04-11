/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryGetBooksHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('library.book.get')
export class LibraryGetBooksResolver {
  constructor(private readonly handler: LibraryGetBooksHandler) {}

  @Query('libraryGetBooks')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<LibraryBook[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
