import { LiteralObject } from '../types/index.js';
import { TimestampValueObject } from '../value-objects/timestamp.value-object.js';
import { UuidValueObject } from '../value-objects/uuid.value-object.js';

export interface AggregateBase {
  id?: UuidValueObject;
  createdAt?: TimestampValueObject;
  updatedAt?: TimestampValueObject;
  deletedAt?: TimestampValueObject;

  toDTO(): LiteralObject;
  toRepository(): LiteralObject;
}
