/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import {
  LibraryDeleteBooksService,
  LibraryGetBooksService,
} from '@app/library/book';
import { AuditingMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryDeleteBooksHandler {
  constructor(
    private readonly deleteService: LibraryDeleteBooksService,
    private readonly getService: LibraryGetBooksService,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    timezone?: string,
    auditing?: AuditingMeta,
  ): Promise<LibraryBook[]> {
    const books = await this.getService.main(queryStatement, constraint, {
      timezone,
    });

    await this.deleteService.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: {
        auditing,
      },
    });

    return books;
  }
}
