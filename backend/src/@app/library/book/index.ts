/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { LibraryBookModel } from './infrastructure/sequelize/library-sequelize-book.model';
export { LibrarySequelizeBookRepository } from './infrastructure/sequelize/library-sequelize-book.repository';

// 3 - export services
export {
  LibraryCountBookService,
  LibraryCreateBookService,
  LibraryCreateBooksService,
  LibraryDeleteBookByIdService,
  LibraryDeleteBooksService,
  LibraryFindBookByIdService,
  LibraryFindBookService,
  LibraryGetBooksService,
  LibraryGetRawBooksService,
  LibraryMaxBookService,
  LibraryMinBookService,
  LibraryPaginateBooksService,
  LibrarySumBookService,
  LibraryUpdateAndIncrementBooksService,
  LibraryUpdateBookByIdService,
  LibraryUpdateBooksService,
  LibraryUpsertBookService,
};

// 4 - export handlers
export {
  LibraryCreateBookHandler,
  LibraryCreateBooksHandler,
  LibraryDeleteBookByIdHandler,
  LibraryDeleteBooksHandler,
  LibraryFindBookByIdHandler,
  LibraryFindBookHandler,
  LibraryGetBooksHandler,
  LibraryGetRawBooksHandler,
  LibraryPaginateBooksHandler,
  LibraryUpdateBookByIdHandler,
  LibraryUpdateBooksHandler,
  LibraryUpsertBookHandler,
};

// 5 - import services
import { LibraryCountBookService } from './application/count/library-count-book.service';
import { LibraryCreateBookService } from './application/create/library-create-book.service';
import { LibraryCreateBooksService } from './application/create/library-create-books.service';
import { LibraryDeleteBookByIdService } from './application/delete/library-delete-book-by-id.service';
import { LibraryDeleteBooksService } from './application/delete/library-delete-books.service';
import { LibraryFindBookByIdService } from './application/find/library-find-book-by-id.service';
import { LibraryFindBookService } from './application/find/library-find-book.service';
import { LibraryGetBooksService } from './application/get/library-get-books.service';
import { LibraryGetRawBooksService } from './application/get/library-get-raw-books.service';
import { LibraryMaxBookService } from './application/max/library-max-book.service';
import { LibraryMinBookService } from './application/min/library-min-book.service';
import { LibraryPaginateBooksService } from './application/paginate/library-paginate-books.service';
import { LibrarySumBookService } from './application/sum/library-sum-book.service';
import { LibraryUpdateAndIncrementBooksService } from './application/update/library-update-and-increment-books.service';
import { LibraryUpdateBookByIdService } from './application/update/library-update-book-by-id.service';
import { LibraryUpdateBooksService } from './application/update/library-update-books.service';
import { LibraryUpsertBookService } from './application/upsert/library-upsert-book.service';

// 6 - import handlers
import { LibraryCreateBookHandler } from './application/create/library-create-book.handler';
import { LibraryCreateBooksHandler } from './application/create/library-create-books.handler';
import { LibraryDeleteBookByIdHandler } from './application/delete/library-delete-book-by-id.handler';
import { LibraryDeleteBooksHandler } from './application/delete/library-delete-books.handler';
import { LibraryFindBookByIdHandler } from './application/find/library-find-book-by-id.handler';
import { LibraryFindBookHandler } from './application/find/library-find-book.handler';
import { LibraryGetBooksHandler } from './application/get/library-get-books.handler';
import { LibraryGetRawBooksHandler } from './application/get/library-get-raw-books.handler';
import { LibraryPaginateBooksHandler } from './application/paginate/library-paginate-books.handler';
import { LibraryUpdateBookByIdHandler } from './application/update/library-update-book-by-id.handler';
import { LibraryUpdateBooksHandler } from './application/update/library-update-books.handler';
import { LibraryUpsertBookHandler } from './application/upsert/library-upsert-book.handler';

export const LibraryBookHandlers = [
  LibraryCreateBookHandler,
  LibraryCreateBooksHandler,
  LibraryPaginateBooksHandler,
  LibraryGetBooksHandler,
  LibraryGetRawBooksHandler,
  LibraryFindBookByIdHandler,
  LibraryFindBookHandler,
  LibraryUpdateBookByIdHandler,
  LibraryUpdateBooksHandler,
  LibraryUpsertBookHandler,
  LibraryDeleteBookByIdHandler,
  LibraryDeleteBooksHandler,
];

export const LibraryBookServices = [
  LibraryCreateBookService,
  LibraryCreateBooksService,
  LibraryPaginateBooksService,
  LibraryGetBooksService,
  LibraryFindBookService,
  LibraryFindBookByIdService,
  LibraryGetRawBooksService,
  LibraryCountBookService,
  LibraryMaxBookService,
  LibraryMinBookService,
  LibrarySumBookService,
  LibraryUpdateBookByIdService,
  LibraryUpdateBooksService,
  LibraryUpdateAndIncrementBooksService,
  LibraryUpsertBookService,
  LibraryDeleteBookByIdService,
  LibraryDeleteBooksService,
];
