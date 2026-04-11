/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryCreateBookInput } from '@api/graphql';
import { LibraryCreateBooksHandler } from '@app/library/book';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('library.book.create')
export class LibraryCreateBooksResolver {
  constructor(private readonly handler: LibraryCreateBooksHandler) {}

  @Mutation('libraryCreateBooks')
  async main(
    @Args('payload') payload: LibraryCreateBookInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
