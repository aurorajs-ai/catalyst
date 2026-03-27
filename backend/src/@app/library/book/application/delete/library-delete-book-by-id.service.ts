/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibrarySequelizeBookRepository } from '@app/library/book';
import { CQMetadata } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryDeleteBookByIdService {
  constructor(private readonly repository: LibrarySequelizeBookRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    cQMetadata?: CQMetadata,
  ): Promise<void> {
    const book = await this.repository.findById(id, {
      constraint,
      cQMetadata,
    });

    await this.repository.deleteById(book.id, {
      deleteOptions: cQMetadata?.repositoryOptions,
      cQMetadata,
    });
  }
}
