/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryCreateBookInput } from '@api/graphql';
import { LibraryCreateBookHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('library.book.create')
export class LibraryCreateBookResolver {
  constructor(private readonly handler: LibraryCreateBookHandler) {}

  @Mutation('libraryCreateBook')
  async main(
    @Args('payload') payload: LibraryCreateBookInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<LibraryBook> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
