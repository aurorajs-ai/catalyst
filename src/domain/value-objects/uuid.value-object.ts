import { Uuid } from '@aurorajs.dev/core-common';
import { BadRequestException } from '@nestjs/common';
import { StringValueObject } from './string.value-object';

export abstract class UuidValueObject extends StringValueObject {
  set value(value: string) {
    // null, undefined and length validation checked in StringValueObject
    if (value && value.length === 36 && !Uuid.validate(value))
      throw new BadRequestException(
        `Value for ${this.validationRules.name} has value: ${value}, not allowed for uuid`,
      );

    super.value = value;
  }

  get value(): string | null | undefined {
    return super.value;
  }
}
