import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { BadRequestException } from '@nestjs/common';

type UpdatePayload = { type?: string | null; value?: string | null };

const isEmpty = (value: string | null | undefined): boolean => value == null || value === '';

/**
 * Applies the SECRET rules of an update-by-id to its payload, before anything is written:
 *   - type stays SECRET and the value is absent, null or empty: the stored ciphertext stays, so
 *     the `value` key is dropped from the payload (the API never returns the secret, so a client
 *     cannot echo it back);
 *   - the type enters or leaves SECRET: a non-empty value must come in the same request, because
 *     the stored one cannot be reinterpreted (ciphertext as plaintext or the reverse);
 *   - any other row: the payload is returned unchanged.
 */
export function toolsKeyValueResolveSecretUpdate<T extends UpdatePayload>(
  storedType: string,
  payload: T,
): T {
  const isStoredSecret = storedType === ToolsKeyValueTypeEnum.SECRET;
  const effectiveType = payload.type ?? storedType;
  const isEffectiveSecret = effectiveType === ToolsKeyValueTypeEnum.SECRET;

  if (isStoredSecret !== isEffectiveSecret) {
    if (isEmpty(payload.value)) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Changing the type from or to SECRET requires a new value in the same request',
        translation: 'tools.error.keyValueSecretTypeChangeRequiresValue',
        placeholders: {},
      });
    }
    return payload;
  }

  if (isStoredSecret && isEmpty(payload.value)) {
    const { value: _omitted, ...rest } = payload;
    return rest as T;
  }

  return payload;
}
