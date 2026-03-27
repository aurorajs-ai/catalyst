/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibrarySequelizeBookRepository } from '@app/library/book';
import { CQMetadata, Pagination } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryPaginateBooksService {
  constructor(private readonly repository: LibrarySequelizeBookRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    cQMetadata?: CQMetadata,
  ): Promise<Pagination<LibraryBook>> {
    return await this.repository.paginate({
      queryStatement,
      constraint,
      cQMetadata,
    });
  }
}
