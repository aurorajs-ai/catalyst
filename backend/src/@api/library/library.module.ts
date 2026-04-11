/**
 * @aurora-catalyst-generated
 * @source cliter/library
 */
import { LibraryHandlers, LibraryModels, LibraryRepositories, LibraryServices } from '@app/library';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { LibraryBookApiControllers, LibraryBookApiResolvers } from './book';

@Module({
  imports: [SharedModule, SequelizeModule.forFeature([...LibraryModels])],
  controllers: [...LibraryBookApiControllers],
  providers: [
    ...LibraryHandlers,
    ...LibraryServices,
    ...LibraryRepositories,
    ...LibraryBookApiResolvers,
  ],
})
export class LibraryModule {}
