/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibrarySequelizeBookRepository } from '@app/library/book';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryDeleteBookByIdService {
  constructor(private readonly repository: LibrarySequelizeBookRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const book = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(book.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
