/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibrarySequelizeBookRepository } from '@app/library/book';
import { CQMetadata } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryCreateBookService {
  constructor(private readonly repository: LibrarySequelizeBookRepository) {}

  async main(payload: any, cQMetadata?: CQMetadata): Promise<void> {
    await this.repository.create(payload, {
      createOptions: cQMetadata?.repositoryOptions,
    });
  }
}
