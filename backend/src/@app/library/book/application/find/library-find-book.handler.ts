/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryFindBookService } from '@app/library/book';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class LibraryFindBookHandler {
  constructor(private readonly findService: LibraryFindBookService) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    timezone?: string,
  ): Promise<LibraryBook> {
    const book = await this.findService.main(queryStatement, constraint, {
      timezone,
    });

    if (!book) {
      throw new NotFoundException(`LibraryBook not found`);
    }

    return book;
  }
}
