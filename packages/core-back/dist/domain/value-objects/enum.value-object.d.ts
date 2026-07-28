import { StringValueObject } from './string.value-object';
export declare abstract class EnumValueObject<T extends string = string> extends StringValueObject {
    set value(value: T);
    get value(): T;
}
//# sourceMappingURL=enum.value-object.d.ts.map