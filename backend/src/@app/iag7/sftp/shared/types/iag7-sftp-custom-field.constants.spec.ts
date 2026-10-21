import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import {
  IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS,
  IAG7_SFTP_CUSTOM_FIELD_ENTITY_TYPE,
  IAG7_SFTP_CUSTOM_FIELD_GROUP,
  IAG7_SFTP_CUSTOM_FIELD_KEY,
} from './iag7-sftp-custom-field.constants.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('the SFTP custom fields of the legal entity', () => {
  const byKey = (key: string) =>
    IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS.find((definition) => definition.key === key);

  it('are attached to the legal entity of the portal, and only to it', () => {
    expect(IAG7_SFTP_CUSTOM_FIELD_ENTITY_TYPE).toBe('BusinessPartnerPortalLegalEntity');
    expect(IAG7_SFTP_CUSTOM_FIELD_GROUP.entityTypes).toEqual(['BusinessPartnerPortalLegalEntity']);
  });

  it('declare exactly the five keys the adapter reads', () => {
    expect(
      IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS.map(({ key }) => key).sort((a, b) => a.localeCompare(b)),
    ).toEqual(Object.values(IAG7_SFTP_CUSTOM_FIELD_KEY).sort((a, b) => a.localeCompare(b)));
  });

  it('give the group and every definition a literal uuid, all different: the seeding gate relies on them', () => {
    const ids = [
      IAG7_SFTP_CUSTOM_FIELD_GROUP.id,
      ...IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS.map(({ id }) => id),
    ];

    for (const id of ids) expect(id).toMatch(UUID);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('put every definition in the group', () => {
    for (const definition of IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS) {
      expect(definition.groupId).toBe(IAG7_SFTP_CUSTOM_FIELD_GROUP.id);
    }
  });

  it('store the password ENCRYPTED, so it is ciphertext at rest and never returned by the API', () => {
    expect(byKey(IAG7_SFTP_CUSTOM_FIELD_KEY.PASSWORD)).toMatchObject({
      type: ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED,
      required: true,
    });
  });

  it('require host, user and password, and leave port and base path optional', () => {
    const required = IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS.filter(({ required }) => required).map(
      ({ key }) => key,
    );

    expect(required.sort((a, b) => a.localeCompare(b))).toEqual(
      [
        IAG7_SFTP_CUSTOM_FIELD_KEY.HOST,
        IAG7_SFTP_CUSTOM_FIELD_KEY.USER,
        IAG7_SFTP_CUSTOM_FIELD_KEY.PASSWORD,
      ].sort((a, b) => a.localeCompare(b)),
    );
  });

  it('declare the port as a whole number', () => {
    expect(byKey(IAG7_SFTP_CUSTOM_FIELD_KEY.PORT)).toMatchObject({
      type: ToolsCustomFieldDefinitionTypeEnum.NUMBER,
      scale: 0,
    });
  });

  it('label the group and every definition in English and Spanish', () => {
    for (const labelled of [IAG7_SFTP_CUSTOM_FIELD_GROUP, ...IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS]) {
      expect(labelled.labelI18n).toEqual({ en: expect.any(String), es: expect.any(String) });
    }
  });
});
