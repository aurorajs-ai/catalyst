/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryUpdateBookByIdInput } from '@api/graphql';
import { LibraryUpsertBookHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('library.book.upsert')
export class LibraryUpsertBookResolver {
  constructor(private readonly handler: LibraryUpsertBookHandler) {}

  @Mutation('libraryUpsertBook')
  async main(
    @Args('payload') payload: LibraryUpdateBookByIdInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<LibraryBook> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
