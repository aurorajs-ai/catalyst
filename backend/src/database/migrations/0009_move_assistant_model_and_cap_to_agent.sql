-- @up
-- The model of the assistant and its cap over all accounts move from two key-values to the agent
-- tools/assistant. The boot must have registered the agent before this runs.
-- Model: when version 1.0 is the active one and the key names another model, a copy of 1.0 with
-- that model is created and activated, and 1.0 is retired. A version a person activated is left as
-- it is. A model that tools.assistant.models declares SELF_HOSTED goes to the openai-compatible
-- provider, with effort "none", the only one it has: no question of an installation that runs its
-- own model goes to a hosted service.
-- Cap: it becomes the monthly limit of the agent. A limit a person already set is kept.
-- The keys are then deleted, so a second run does nothing. A value whose agent is missing fails the
-- script, which keeps the keys.
DO $$
DECLARE
  configured text;
  cap text;
  assistant uuid;
  major uuid;
  base tools_agent_version%ROWTYPE;
  self_hosted boolean;
  added uuid;
BEGIN
  SELECT NULLIF(btrim(value), '') INTO configured
  FROM tools_key_value
  WHERE key = 'tools.assistant.model' AND is_active AND deleted_at IS NULL;
  SELECT NULLIF(btrim(value), '') INTO cap
  FROM tools_key_value
  WHERE key = 'tools.assistant.monthlyTokenCap' AND is_active AND deleted_at IS NULL;

  IF configured IS NOT NULL OR cap IS NOT NULL THEN
    SELECT a.id, m.id INTO assistant, major
    FROM tools_agent a
    JOIN tools_agent_major m ON m.agent_id = a.id AND m.number = 1
    WHERE a.bounded_context = 'tools' AND a.code = 'assistant';
    IF major IS NULL THEN
      RAISE EXCEPTION 'The agent tools/assistant is not registered: boot the application first';
    END IF;
  END IF;

  IF cap IS NOT NULL THEN
    UPDATE tools_agent SET monthly_token_limit = cap::numeric::integer, updated_at = now()
    WHERE id = assistant AND monthly_token_limit IS NULL;
  END IF;

  IF configured IS NOT NULL THEN
    SELECT * INTO base
    FROM tools_agent_version
    WHERE major_id = major AND minor = 0 AND status = 'ACTIVE' AND model <> configured
    FOR UPDATE;

    IF FOUND THEN
      SELECT value::jsonb -> configured ->> 'hosting' = 'SELF_HOSTED' INTO self_hosted
      FROM tools_key_value
      WHERE key = 'tools.assistant.models' AND is_active AND deleted_at IS NULL;

      added := gen_random_uuid();
      -- Retired first: one active version per major version at every statement.
      UPDATE tools_agent_version SET status = 'RETIRED', updated_at = now() WHERE id = base.id;
      INSERT INTO tools_agent_version (
        id, major_id, minor, status, provider, model, effort, max_tokens,
        system_prompt, message_template, descriptions, created_at, updated_at
      )
      SELECT added, major, max(minor) + 1, 'ACTIVE',
             CASE WHEN self_hosted THEN 'openai-compatible' ELSE base.provider END,
             configured,
             CASE WHEN self_hosted THEN 'none' ELSE base.effort END,
             base.max_tokens, base.system_prompt, base.message_template, base.descriptions,
             now(), now()
      FROM tools_agent_version
      WHERE major_id = major;
      INSERT INTO tools_agent_activation (
        id, version_id, previous_version_id, reason, created_at, updated_at
      )
      VALUES (
        gen_random_uuid(), added, base.id,
        'Migration: the model configured in the key-value tools.assistant.model', now(), now()
      );
      -- What the last check said was about the other model; the next boot checks again.
      UPDATE tools_agent_major
      SET state = NULL, state_message = NULL, checked_at = NULL,
          model_retires_at = NULL, model_warning = NULL, updated_at = now()
      WHERE id = major;
    END IF;
  END IF;

  DELETE FROM tools_key_value
  WHERE key IN ('tools.assistant.model', 'tools.assistant.monthlyTokenCap');
END $$;

-- @down
-- For a rollback to the previous release, which reads the keys: they come back with the model of
-- the active version and the monthly limit of the agent. The versions and the limit stay.
INSERT INTO tools_key_value (id, key, type, value, is_cached, is_active, description, created_at, updated_at)
SELECT 'e6e29281-8af4-4973-a5b0-41722468d4c2'::uuid, 'tools.assistant.model', 'STRING', v.model,
       true, true,
       'Model id the assistant provider is asked to use. Null or empty makes every question fail until set.',
       now(), now()
FROM tools_agent a
JOIN tools_agent_major m ON m.agent_id = a.id AND m.number = 1
JOIN tools_agent_version v ON v.major_id = m.id AND v.status = 'ACTIVE'
WHERE a.bounded_context = 'tools' AND a.code = 'assistant'
ON CONFLICT (key) DO NOTHING;
INSERT INTO tools_key_value (id, key, type, value, is_cached, is_active, description, created_at, updated_at)
SELECT 'c02c892b-849d-4339-947c-70de277fa5ed'::uuid, 'tools.assistant.monthlyTokenCap', 'NUMBER',
       a.monthly_token_limit::text, true, true,
       'Global monthly token cap across all accounts. Null means no global cap.', now(), now()
FROM tools_agent a
WHERE a.bounded_context = 'tools' AND a.code = 'assistant'
ON CONFLICT (key) DO NOTHING;
