/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryGetBooksService } from '@app/library/book';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryGetBooksHandler {
  constructor(private readonly getService: LibraryGetBooksService) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    timezone?: string,
  ): Promise<LibraryBook[]> {
    return await this.getService.main(queryStatement, constraint, {
      timezone,
    });
  }
}
