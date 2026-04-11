/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook, LibraryUpdateBookByIdInput } from '@api/graphql';
import { LibraryFindBookByIdService, LibraryUpdateBookByIdService } from '@app/library/book';
import { LibraryBookFieldSchema } from '@app/library/book/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Obj, QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class LibraryUpdateBookByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: LibraryUpdateBookByIdService,
    private readonly findByIdService: LibraryFindBookByIdService,
  ) {}

  @EmitEvent('library.book.updated')
  @ApplySchema(LibraryBookFieldSchema)
  async main(
    payload: LibraryUpdateBookByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<LibraryBook> {
    const book = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!book) {
      throw new NotFoundException(`LibraryBook with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diff(payload, book);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
