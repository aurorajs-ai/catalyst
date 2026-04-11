/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryGetRawBooksHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('library.book.get')
export class LibraryGetRawBooksResolver {
  constructor(private readonly handler: LibraryGetRawBooksHandler) {}

  @Query('libraryGetRawBooks')
  async main(@Args('sql') sql?: string, @Timezone() timezone?: string): Promise<LibraryBook[]> {
    return await this.handler.main(sql, {
      timezone,
    });
  }
}
