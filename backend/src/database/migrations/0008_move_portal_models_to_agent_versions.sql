-- @up
-- The model that reads a supplier invoice moves from two key-values of the portal to the versions
-- of its agents. The boot must have registered the agents before this runs. For each agent whose
-- version 1.0 is the active one and names another model, a copy of 1.0 with the configured model is
-- created and activated, and 1.0 is retired. A version a person activated is left as it is. The keys
-- are then deleted, so a second run does nothing. A configured model whose agent is missing fails
-- the script, which keeps the key.
DO $$
DECLARE
  target record;
  configured text;
  major uuid;
  base tools_agent_version%ROWTYPE;
  added uuid;
BEGIN
  FOR target IN
    SELECT * FROM (VALUES
      ('businessPartnerPortal.extractionStepOne.model', 'invoice-step-one'),
      ('businessPartnerPortal.extractionStepTwo.model', 'invoice-fields'),
      ('businessPartnerPortal.extractionStepTwo.model', 'invoice-review')
    ) AS portal (key, code)
  LOOP
    SELECT NULLIF(btrim(value), '') INTO configured
    FROM tools_key_value
    WHERE key = target.key AND is_active AND deleted_at IS NULL;
    CONTINUE WHEN configured IS NULL;

    SELECT m.id INTO major
    FROM tools_agent a
    JOIN tools_agent_major m ON m.agent_id = a.id AND m.number = 1
    WHERE a.bounded_context = 'business-partner-portal' AND a.code = target.code;
    IF major IS NULL THEN
      RAISE EXCEPTION 'The agent business-partner-portal/% is not registered: boot the application first', target.code;
    END IF;

    SELECT * INTO base
    FROM tools_agent_version
    WHERE major_id = major AND minor = 0 AND status = 'ACTIVE' AND model <> configured
    FOR UPDATE;
    CONTINUE WHEN NOT FOUND;

    added := gen_random_uuid();
    -- Retired first: one active version per major version at every statement.
    UPDATE tools_agent_version SET status = 'RETIRED', updated_at = now() WHERE id = base.id;
    INSERT INTO tools_agent_version (
      id, major_id, minor, status, provider, model, effort, max_tokens,
      system_prompt, message_template, descriptions, created_at, updated_at
    )
    SELECT added, major, max(minor) + 1, 'ACTIVE', base.provider, configured, base.effort,
           base.max_tokens, base.system_prompt, base.message_template, base.descriptions,
           now(), now()
    FROM tools_agent_version
    WHERE major_id = major;
    INSERT INTO tools_agent_activation (
      id, version_id, previous_version_id, reason, created_at, updated_at
    )
    VALUES (
      gen_random_uuid(), added, base.id,
      'Migration: the model configured in the key-value ' || target.key, now(), now()
    );
    -- What the last check said was about the other model; the next boot checks again.
    UPDATE tools_agent_major
    SET state = NULL, state_message = NULL, checked_at = NULL,
        model_retires_at = NULL, model_warning = NULL, updated_at = now()
    WHERE id = major;
  END LOOP;

  DELETE FROM tools_key_value
  WHERE key IN ('businessPartnerPortal.extractionStepOne.model',
                'businessPartnerPortal.extractionStepTwo.model');
END $$;

-- @down
-- For a rollback to the previous release, which reads the keys: each one comes back with the model
-- of the active version. The versions stay.
INSERT INTO tools_key_value (id, key, type, value, is_cached, is_active, description, created_at, updated_at)
SELECT portal.id::uuid, portal.key, 'STRING', v.model, true, true, portal.description, now(), now()
FROM (VALUES
  ('3e8a1f6c-5d27-4b90-a1c4-7f2d9e0b8a35', 'businessPartnerPortal.extractionStepOne.model',
   'invoice-step-one', 'Anthropic model that reads the document in extraction step 1'),
  ('aa0bbf90-3bd6-48e2-84eb-f697f2723702', 'businessPartnerPortal.extractionStepTwo.model',
   'invoice-fields', 'Anthropic model that reads the fields of extraction step 2')
) AS portal (id, key, code, description)
JOIN tools_agent a ON a.bounded_context = 'business-partner-portal' AND a.code = portal.code
JOIN tools_agent_major m ON m.agent_id = a.id AND m.number = 1
JOIN tools_agent_version v ON v.major_id = m.id AND v.status = 'ACTIVE'
ON CONFLICT (key) DO NOTHING;
