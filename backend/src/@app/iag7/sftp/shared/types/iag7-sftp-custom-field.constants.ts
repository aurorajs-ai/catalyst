import {
  ToolsCustomFieldDefinitionTypeEnum,
  type ToolsCreateCustomFieldDefinitionInput,
  type ToolsCreateCustomFieldGroupInput,
} from '@api/graphql.js';

/**
 * The `aggregateName` of the legal entity of the portal: the discriminator `tools` stores in
 * `custom_field_group.entityTypes` and uses to route the values to the legal entity table. A literal
 * on purpose: `@app/iag7` never imports the portal.
 */
export const IAG7_SFTP_CUSTOM_FIELD_ENTITY_TYPE = 'BusinessPartnerPortalLegalEntity';

/** The keys of the SFTP custom fields, the names the adapter reads the values by. */
export const IAG7_SFTP_CUSTOM_FIELD_KEY = {
  HOST: 'sftpHost',
  PORT: 'sftpPort',
  BASE_PATH: 'sftpBasePath',
  USER: 'sftpUser',
  PASSWORD: 'sftpPassword',
  HOST_KEY_FINGERPRINT: 'sftpHostKeyFingerprint',
} as const;

// Literal ids, chosen once: the seeding gate recognises its own group by id on every boot.
export const IAG7_SFTP_CUSTOM_FIELD_GROUP_ID = '02a6723c-0db2-482d-aad4-7197541f7a62';

/** The group the SFTP settings of a legal entity are shown in (a section of its standard record). */
export const IAG7_SFTP_CUSTOM_FIELD_GROUP: ToolsCreateCustomFieldGroupInput = {
  id: IAG7_SFTP_CUSTOM_FIELD_GROUP_ID,
  code: 'iag7SftpArchive',
  labelI18n: { en: 'SFTP archive', es: 'Archivo SFTP' },
  sort: 10,
  isTab: false,
  entityTypes: [IAG7_SFTP_CUSTOM_FIELD_ENTITY_TYPE],
};

const definition = (
  fields: Pick<ToolsCreateCustomFieldDefinitionInput, 'id' | 'key' | 'type' | 'sort'> &
    Partial<ToolsCreateCustomFieldDefinitionInput>,
): ToolsCreateCustomFieldDefinitionInput => ({
  groupId: IAG7_SFTP_CUSTOM_FIELD_GROUP_ID,
  required: false,
  searchable: false,
  filterable: false,
  ...fields,
});

/**
 * The five SFTP settings of a legal entity. All of them are optional: a legal entity
 * without an archive SFTP must still save, and the archive reports an incomplete configuration
 * (host, user or password missing) instead. The port defaults to 22 and the base folder to the home of the user, so
 * both may stay empty. The password is ENCRYPTED: stored as ciphertext and never returned by the API.
 */
export const IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS: ToolsCreateCustomFieldDefinitionInput[] = [
  definition({
    id: '4da9fe50-151e-48ef-a2bd-87f357a4b9a4',
    key: IAG7_SFTP_CUSTOM_FIELD_KEY.HOST,
    type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
    labelI18n: { en: 'Host', es: 'Servidor' },
    sort: 10,
  }),
  definition({
    id: 'da895937-579d-4bf7-a3a2-93bc0ef9421d',
    key: IAG7_SFTP_CUSTOM_FIELD_KEY.PORT,
    type: ToolsCustomFieldDefinitionTypeEnum.NUMBER,
    labelI18n: { en: 'Port', es: 'Puerto' },
    scale: 0,
    sort: 20,
  }),
  definition({
    id: 'b839017b-1296-4e24-8ded-860efdfeaf4c',
    key: IAG7_SFTP_CUSTOM_FIELD_KEY.BASE_PATH,
    type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
    labelI18n: { en: 'Base path', es: 'Ruta base' },
    sort: 30,
  }),
  definition({
    id: '3c135c78-dbbd-42f7-b545-880354f518a5',
    key: IAG7_SFTP_CUSTOM_FIELD_KEY.USER,
    type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
    labelI18n: { en: 'User', es: 'Usuario' },
    sort: 40,
  }),
  definition({
    id: '6c8eb12b-d03e-48b1-a8ca-b310cc255bd7',
    key: IAG7_SFTP_CUSTOM_FIELD_KEY.PASSWORD,
    type: ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED,
    labelI18n: { en: 'Password', es: 'Contraseña' },
    sort: 50,
  }),
  // Optional at the form level like the others, but the archive refuses to connect without it: the
  // server key is always verified. Format: OpenSSH `SHA256:<base64 without padding>`.
  definition({
    id: '4e5de282-7790-4465-8436-a7e1484a6f78',
    key: IAG7_SFTP_CUSTOM_FIELD_KEY.HOST_KEY_FINGERPRINT,
    type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
    labelI18n: { en: 'Host key fingerprint', es: 'Huella de la clave del servidor' },
    sort: 60,
  }),
];
