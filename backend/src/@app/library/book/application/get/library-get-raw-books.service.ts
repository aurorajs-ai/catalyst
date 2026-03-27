/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibrarySequelizeBookRepository } from '@app/library/book';
import { CQMetadata } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryGetRawBooksService {
  constructor(private readonly repository: LibrarySequelizeBookRepository) {}

  async main(rawSQL?: string, cQMetadata?: CQMetadata): Promise<LibraryBook[]> {
    return await this.repository.rawSQL({
      rawSQL,
      cQMetadata,
    });
  }
}
