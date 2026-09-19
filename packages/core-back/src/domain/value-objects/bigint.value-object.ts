import { NumberValueObject } from './number.value-object.js';

export abstract class BigintValueObject extends NumberValueObject {
  set value(value: number | null | undefined) {
    if (typeof value === 'string') {
      super.value = value ? Number(value) : null;
    } else {
      super.value = value;
    }
  }

  get value(): number | null | undefined {
    return super.value;
  }
}
