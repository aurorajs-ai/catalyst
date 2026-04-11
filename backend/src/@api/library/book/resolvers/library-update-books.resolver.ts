/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryUpdateBooksInput } from '@api/graphql';
import { LibraryUpdateBooksHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('library.book.update')
export class LibraryUpdateBooksResolver {
  constructor(private readonly handler: LibraryUpdateBooksHandler) {}

  @Mutation('libraryUpdateBooks')
  async main(
    @Args('payload') payload: LibraryUpdateBooksInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<LibraryBook[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
