import { Crypt } from '../shared/index.js';
import { StringValueObject } from './string.value-object.js';

export abstract class PasswordValueObject extends StringValueObject {
  set value(value: string) {
    this.validateStringRules(value);
    super.value = value && this.data.haveToEncrypt ? Crypt.hash(value) : value;
  }

  get value(): string | null | undefined {
    return super.value;
  }
}
