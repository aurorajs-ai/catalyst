import { Injectable } from '@nestjs/common';
import {
  ICommand,
  CommandBus as NestCommandBusImplementation,
} from '@nestjs/cqrs';
import { ICommandBus } from '../../domain/cqrs';

@Injectable()
export class NestCommandBus implements ICommandBus {
  constructor(private readonly commandBus: NestCommandBusImplementation) {}

  async dispatch<T, R = any>(command: T): Promise<R> {
    return await this.commandBus.execute(command as ICommand);
  }
}
