/**
 * @aurora-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibrarySequelizeBookRepository } from '@app/library/book';
import { CQMetadata } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryUpdateBookByIdService {
  constructor(private readonly repository: LibrarySequelizeBookRepository) {}

  async main(
    payload: any,
    constraint?: QueryStatement,
    cQMetadata?: CQMetadata,
  ): Promise<void> {
    // update by id
    await this.repository.updateById(payload, {
      constraint,
      cQMetadata,
      updateByIdOptions: cQMetadata?.repositoryOptions,
    });
  }
}
