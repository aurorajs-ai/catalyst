/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryDeleteBookByIdService, LibraryFindBookByIdService } from '@app/library/book';
import { LibraryBookFieldSchema } from '@app/library/book/domain';
import { EmitEvent, Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class LibraryDeleteBookByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: LibraryDeleteBookByIdService,
    private readonly findByIdService: LibraryFindBookByIdService,
  ) {}

  @EmitEvent('library.book.deleted')
  @Format(LibraryBookFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<LibraryBook> {
    const book = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!book) {
      throw new NotFoundException(`LibraryBook with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return book;
  }
}
