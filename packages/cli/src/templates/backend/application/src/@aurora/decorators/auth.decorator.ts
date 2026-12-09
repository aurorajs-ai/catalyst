import { Permissions } from '@aurorajs.dev/core-back';
import { authenticationGuards } from '@config/authentication/index.js';
import { applyDecorators, UseGuards } from '@nestjs/common';

export function Auth(...permissions: string[]): MethodDecorator & ClassDecorator {
  // @nestjs/common >= 12.6.1 widens the return type of applyDecorators, which no longer
  // satisfies a class or method decorator on its own; the cast keeps both usages compiling.
  return applyDecorators(Permissions(...permissions), UseGuards(...authenticationGuards)) as MethodDecorator &
    ClassDecorator;
}
