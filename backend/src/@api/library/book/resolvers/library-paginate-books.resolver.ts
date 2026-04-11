/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { LibraryPaginateBooksHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('library.book.get')
export class LibraryPaginateBooksResolver {
  constructor(private readonly handler: LibraryPaginateBooksHandler) {}

  @Query('libraryPaginateBooks')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
