/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryCreateBookInput } from '@api/graphql';
import { LibraryCreateBookService, LibraryFindBookByIdService } from '@app/library/book';
import { LibraryBookFieldSchema } from '@app/library/book/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class LibraryCreateBookHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: LibraryCreateBookService,
    private readonly findByIdService: LibraryFindBookByIdService,
  ) {}

  @EmitEvent('library.book.created')
  @ApplySchema(LibraryBookFieldSchema)
  async main(payload: LibraryCreateBookInput, handlerMeta?: HandlerMeta): Promise<LibraryBook> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
