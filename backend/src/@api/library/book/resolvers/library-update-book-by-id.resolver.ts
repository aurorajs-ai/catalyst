/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryUpdateBookByIdInput } from '@api/graphql';
import { LibraryUpdateBookByIdHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('library.book.update')
export class LibraryUpdateBookByIdResolver {
  constructor(private readonly handler: LibraryUpdateBookByIdHandler) {}

  @Mutation('libraryUpdateBookById')
  async main(
    @Args('payload') payload: LibraryUpdateBookByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<LibraryBook> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
