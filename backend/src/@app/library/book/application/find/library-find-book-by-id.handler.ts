/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryFindBookByIdService } from '@app/library/book';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class LibraryFindBookByIdHandler {
  constructor(private readonly findByIdService: LibraryFindBookByIdService) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    timezone?: string,
  ): Promise<LibraryBook> {
    const book = await this.findByIdService.main(id, constraint, {
      timezone,
    });

    if (!book) {
      throw new NotFoundException(`LibraryBook with id: ${id}, not found`);
    }

    return book;
  }
}
