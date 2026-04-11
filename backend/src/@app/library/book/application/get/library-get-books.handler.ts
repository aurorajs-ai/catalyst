/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryGetBooksService } from '@app/library/book';
import { LibraryBookFieldSchema } from '@app/library/book/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryGetBooksHandler {
  constructor(private readonly getService: LibraryGetBooksService) {}

  @Format(LibraryBookFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<LibraryBook[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
