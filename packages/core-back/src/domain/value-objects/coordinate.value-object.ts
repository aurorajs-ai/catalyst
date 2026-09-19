import { BadRequestException } from '@nestjs/common';
import { DecimalValueObject } from './decimal.value-object.js';

export abstract class CoordinateValueObject extends DecimalValueObject {
  set value(value: number | null | undefined) {
    if (
      value != null &&
      !/^[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?),\s*[-+]?(180(\.0+)?|((1[0-7]\d)|([1-9]?\d))(\.\d+)?)$/.test(
        value.toString(),
      )
    )
      throw new BadRequestException(
        `Value for ${this.validationRules.name} has to be a coordinate value`,
      );
    super.value = value;
  }

  get value(): number | null | undefined {
    return super.value;
  }

  toString(): string {
    return this.value?.toString() ?? '';
  }
}
