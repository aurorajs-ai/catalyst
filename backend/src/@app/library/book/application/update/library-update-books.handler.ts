/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryUpdateBooksInput } from '@api/graphql';
import { LibraryGetBooksService, LibraryUpdateBooksService } from '@app/library/book';
import { LibraryBookFieldSchema } from '@app/library/book/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class LibraryUpdateBooksHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: LibraryUpdateBooksService,
    private readonly getService: LibraryGetBooksService,
  ) {}

  @EmitEvent('library.book.updated')
  @ApplySchema(LibraryBookFieldSchema)
  async main(
    payload: LibraryUpdateBooksInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<LibraryBook[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
