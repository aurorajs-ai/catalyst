/**
 * @aurora-catalyst-generated
 * @source cliter/iam
 */
import { IamHandlers, IamModels, IamRepositories, IamServices } from '@app/iam';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { IamSeeder } from './iam.seeder';
import { IamTagApiControllers, IamTagApiResolvers } from './tag';

@Module({
  imports: [SharedModule, SequelizeModule.forFeature([...IamModels])],
  controllers: [...IamTagApiControllers],
  providers: [
    IamSeeder,
    ...IamHandlers,
    ...IamServices,
    ...IamRepositories,
    ...IamTagApiResolvers,
  ],
})
export class IamModule {}
