/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { LibraryBook } from '@api/graphql';
import { LibraryBookModel } from '@app/library/book';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class LibrarySequelizeBookRepository extends SequelizeCatalystRepository<
  LibraryBookModel,
  LibraryBook
> {
  constructor(
    @InjectModel(LibraryBookModel)
    public readonly repository: typeof LibraryBookModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
