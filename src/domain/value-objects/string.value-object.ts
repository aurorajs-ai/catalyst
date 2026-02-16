/* eslint-disable max-len */
import { BadRequestException } from '@nestjs/common';
import { ValueObject } from './value-object';

export abstract class StringValueObject extends ValueObject<
  string | null | undefined
> {
  set value(value: string | null | undefined) {
    this.validateStringRules(value);

    super.value = value;
  }

  get value(): string | null | undefined {
    if (this._value === '') return null;
    return super.value;
  }

  validateStringRules(value: string | null | undefined): void {
    if (this.validationRules.nullable === false && value === '')
      throw new BadRequestException(
        `Value for ${this.validationRules.name} must be defined, can not be null`,
      );

    if (value !== null && value !== undefined) {
      if (
        !!this.validationRules?.minLength &&
        value?.length < this.validationRules.minLength
      )
        throw new BadRequestException(
          `Value for ${this.validationRules.name} is too short, has a minimum length of ${this.validationRules.minLength}`,
        );
      if (
        !!this.validationRules?.maxLength &&
        value?.length > this.validationRules.maxLength
      )
        throw new BadRequestException(
          `Value for ${this.validationRules.name} is too large, has a maximum length of ${this.validationRules.maxLength}`,
        );
      if (
        !!this.validationRules?.length &&
        value?.length !== this.validationRules.length
      )
        throw new BadRequestException(
          `Value for ${this.validationRules.name} is not allowed, must be a length of ${this.validationRules.length}`,
        );
    }
  }

  toString(): string {
    return this.value ?? '';
  }
}
