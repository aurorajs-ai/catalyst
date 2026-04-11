/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryCreateBookInput } from '@api/graphql';
import { LibraryCreateBooksService } from '@app/library/book';
import { LibraryBookFieldSchema } from '@app/library/book/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class LibraryCreateBooksHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: LibraryCreateBooksService,
  ) {}

  @EmitEvent('library.book.created', { returnInputPayload: true })
  @ApplySchema(LibraryBookFieldSchema)
  async main(payload: LibraryCreateBookInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
