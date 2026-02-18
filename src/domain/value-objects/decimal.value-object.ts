import { BadRequestException } from '@nestjs/common';
import { NumberValueObject } from './number.value-object';

export abstract class DecimalValueObject extends NumberValueObject {
  set value(value: number | null | undefined) {
    if (
      value != null &&
      !(this.validationRules.undefinable && value === undefined)
    ) {
      // get integers and decimals length
      const decimalCounter = this.decimalCount(value as number);
      const integersLimit =
        this.validationRules.decimals![0] - this.validationRules.decimals![1];
      const decimalsLimit = this.validationRules.decimals![1];

      if (decimalCounter.integers > integersLimit)
        throw new BadRequestException(
          `Value for ${this.validationRules.name} is too large, has a maximum length of ${integersLimit} integers in ${value} number`,
        );
      if (decimalCounter.decimals > decimalsLimit)
        throw new BadRequestException(
          `Value for ${this.validationRules.name} is too large, has a maximum length of ${decimalsLimit} decimals in ${value} number`,
        );
    }

    super.value = value;
  }

  get value(): number | null | undefined {
    const val = super.value;
    return typeof val === 'number'
      ? val
      : Number.isNaN(Number.parseFloat(val as unknown as string))
        ? (val as unknown as number)
        : Number.parseFloat(val as unknown as string);
  }

  toString(): string {
    return this.value?.toString() ?? '';
  }

  decimalCount(value: number): { integers: number; decimals: number } {
    // get absolute value of number and convert to string
    const n = String(Math.abs(value));

    if (n.includes('.')) {
      return {
        integers: n.split('.')[0].length,
        decimals: n.split('.')[1].length,
      };
    }
    // String Does Not Contain Decimal
    return {
      integers: n.length,
      decimals: 0,
    };
  }
}
