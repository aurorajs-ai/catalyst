/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryUpdateBookByIdInput } from '@api/graphql';
import { LibraryFindBookByIdService, LibraryUpsertBookService } from '@app/library/book';
import { LibraryBookFieldSchema } from '@app/library/book/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class LibraryUpsertBookHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly upsertService: LibraryUpsertBookService,
    private readonly findByIdService: LibraryFindBookByIdService,
  ) {}

  @EmitEvent('library.book.upserted')
  @ApplySchema(LibraryBookFieldSchema)
  async main(payload: LibraryUpdateBookByIdInput, handlerMeta?: HandlerMeta): Promise<LibraryBook> {
    await this.upsertService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
