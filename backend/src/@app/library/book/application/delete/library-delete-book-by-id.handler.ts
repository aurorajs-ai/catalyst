/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import {
  LibraryDeleteBookByIdService,
  LibraryFindBookByIdService,
} from '@app/library/book';
import { AuditingMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class LibraryDeleteBookByIdHandler {
  constructor(
    private readonly deleteByIdService: LibraryDeleteBookByIdService,
    private readonly findByIdService: LibraryFindBookByIdService,
  ) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    timezone?: string,
    auditing?: AuditingMeta,
  ): Promise<LibraryBook> {
    const book = await this.findByIdService.main(id, constraint, {
      timezone,
    });

    if (!book) {
      throw new NotFoundException(`LibraryBook with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, {
      timezone,
      repositoryOptions: {
        auditing,
      },
    });

    return book;
  }
}
