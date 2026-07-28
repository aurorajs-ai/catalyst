import { DataValueObject, ValidationRules } from '../types';
import { IValueObject } from './value-object.interface';
export declare abstract class ValueObject<T> implements IValueObject<T> {
    readonly type: string;
    validationRules: ValidationRules;
    data: DataValueObject;
    protected _value: T;
    set value(value: T);
    get value(): T;
    constructor(dataValue: T | DataValueObject | undefined, validationRules?: ValidationRules, data?: DataValueObject | T);
}
//# sourceMappingURL=value-object.d.ts.map