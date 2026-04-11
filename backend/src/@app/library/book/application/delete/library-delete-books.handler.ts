/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryDeleteBooksService, LibraryGetBooksService } from '@app/library/book';
import { LibraryBookFieldSchema } from '@app/library/book/domain';
import { EmitEvent, Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class LibraryDeleteBooksHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: LibraryDeleteBooksService,
    private readonly getService: LibraryGetBooksService,
  ) {}

  @EmitEvent('library.book.deleted')
  @Format(LibraryBookFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<LibraryBook[]> {
    const books = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return books;
  }
}
