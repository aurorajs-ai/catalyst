/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryFindBookByIdService } from '@app/library/book';
import { LibraryBookFieldSchema } from '@app/library/book/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class LibraryFindBookByIdHandler {
  constructor(private readonly findByIdService: LibraryFindBookByIdService) {}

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

    return book;
  }
}
