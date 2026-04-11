/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryFindBookService } from '@app/library/book';
import { LibraryBookFieldSchema } from '@app/library/book/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class LibraryFindBookHandler {
  constructor(private readonly findService: LibraryFindBookService) {}

  @Format(LibraryBookFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<LibraryBook> {
    const book = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!book) {
      throw new NotFoundException(`LibraryBook not found`);
    }

    return book;
  }
}
