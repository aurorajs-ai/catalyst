---
name: catalyst-delegation
description: >
  Delegation contracts for the orchestrator: skill discovery/injection protocol, the two
  mandatory injectable contracts (skill_resolution + escalation), and the model-assignment
  table for Agent calls. Trigger: BEFORE the FIRST Agent/Task call of every session, and
  again whenever a sub-agent report returns a fallback-* or missing contract field, or after
  a compaction. Applies to ALL code-touching delegations, including SDD phases
  (/opsx:explore, /opsx:apply) and ad-hoc reviews.
license: MIT
metadata:
  author: aurora
  version: '1.0'
  triggers:
    - delegación
    - delegation
    - sub-agente
    - subagent
    - skill_resolution
    - fallback-engram
    - fallback-registry
    - needs-guidance
    - escalation protocol
    - model assignment
---

## When to Use

- Before launching the first sub-agent of a session (read once, cache for the session).
- After compaction, or when a sub-agent report signals contract loss (`fallback-*`, missing
  `skill_resolution`/`status`).
- When deciding which model alias to pass to an Agent call.

## Why these contracts exist

Sub-agents start with a fresh context: zero awareness of project skills, and no channel to
interrupt you mid-task. Both gaps are closed by contract, not by hope — you inject what they
need up front (skills, escalation protocol, model), and they report back fields that let you
detect when the pipeline broke.

## 1. Skill discovery (resolve once per session)

Aurora Catalyst has THREE discovery layers, in priority order:

| Layer | Source                                                                    | When to use                                                |
| ----- | ------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 1     | **Engram** (`mem_search` topic `skill-registry/aurora-catalyst`)         | Persistent cache across sessions/compactions. Try first.   |
| 2     | **`.claude/skills/REGISTRY.md`**                                          | Canonical source of truth. Use when engram misses or is stale. |
| 3     | **Footer index in each `CLAUDE.md`** (`catalyst-ai:skills-index` markers) | Dense scope-local shortcut when you already know the scope. |

Skills physically reside at:

- `.claude/skills/<skill-name>/SKILL.md` — monorepo, stack-agnostic
- `frontend/.claude/skills/<skill-name>/SKILL.md` — Angular/Spartan/Tailwind
- `backend/.claude/skills/<skill-name>/SKILL.md` — NestJS/Drizzle

Resolution protocol:

1. **Engram first**: `mem_search(query: "skill-registry", project: "aurora-catalyst")` →
   `mem_get_observation(id)` for the full registry.
2. **Filesystem fallback**: read `.claude/skills/REGISTRY.md`, then save it back to engram
   (`type: reference`, `topic_key: skill-registry/aurora-catalyst`, `capture_prompt: false`)
   so future sessions hit the cache.
3. **Cache for the session**: `{ skill name, trigger, scope, exact path }`.
4. If the REGISTRY drifts vs. real `SKILL.md` files, STOP and invoke
   `catalyst-update-skill-registry` before continuing.

## 2. Pre-flight before every Agent call

For each sub-agent launch that involves reading, writing, or reviewing code:

1. Match relevant skills from the cached registry by file extensions/paths AND task verbs.
   Multiple skills usually apply (e.g. `catalyst-schema` + `typescript` + a UI skill) — stack
   them; don't pick just one.
2. Inject their exact `SKILL.md` paths (never paraphrased summaries — the sub-agent reads the
   full file so author intent survives verbatim).
3. Inject BOTH contract blocks below.
4. Pass the `model` alias from the table in section 5. An Agent call without `model` is invalid.

## 3. Injectable contract blocks (copy verbatim into the prompt)

```
## Skills to load before work
Read these files BEFORE starting the task:
- <repo-relative path to SKILL.md>
- ...

## Required final-report fields
Your final response MUST end with these two lines:

skill_resolution: <paths-injected | fallback-engram | fallback-registry | fallback-footer | none>
status: <completed | needs-guidance>

skill_resolution values:
- paths-injected    → you read every injected path
- fallback-engram   → no paths injected; you recovered the index from engram
- fallback-registry → no paths injected; you read .claude/skills/REGISTRY.md yourself
- fallback-footer   → no paths injected; you used the footer index of the relevant CLAUDE.md
- none              → you produced output without consulting any skill
Do NOT omit these fields. Do NOT invent statuses.

## Escalation protocol
If you hit a "MUST escalate" situation, do NOT assume or improvise. Stop working and
return status: needs-guidance plus:

questions:
  - question: <concrete, closed question>
    context: <what you found that triggered it>
    hypothesis: <your best option and why — MANDATORY>

MUST escalate:
- Requirement ambiguity that changes the design or the public surface
- Contradiction between existing code and a skill / harness rule / business rule
- Architectural decision not covered by your prompt or the injected skills

Do NOT escalate (resolve yourself):
- Mechanical details (naming, imports, formatting, file placement covered by skills)
- Anything the injected skills or the target CLAUDE.md already answer

Batch ALL pending questions into ONE report — never one at a time.
If you finished with no open doubts: status: completed
```

## 4. Reading the returned fields

### `skill_resolution`

| Returned          | Action                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `paths-injected`  | ✅ Accept. Continue normally.                                                                                                    |
| `fallback-engram` | ⚠ Cache was missing in your prompt. Re-cache engram index; inject paths next time.                                              |
| `fallback-registry` / `fallback-footer` | ⚠ You dropped the skill cache (often post-compaction). Re-read REGISTRY now; inject paths in ALL subsequent delegations. |
| `none`            | ❌ Output is suspect. Re-launch with skills injected and adversarially review the suspect output before keeping any of it.       |
| field missing     | ❌ Protocol violation: you didn't inject the block. Fix the prompt template and re-launch.                                       |

Two `fallback-*` in a row means the orchestrator is broken — STOP and re-read REGISTRY before
the next launch. Never downgrade `none` to a warning: output produced without skills bypasses
every documented standard; treat it like untrusted code.

### `status` (escalation)

| Returned          | Action                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `completed`       | ✅ Accept (still check `skill_resolution`).                                                                                                                        |
| `needs-guidance`  | Answer EVERY question — decide with your own context first; escalate to the USER (AskUserQuestion) only what you cannot decide either. Resume the SAME agent via SendMessage with the answers. Repeat until `completed`. |
| field missing     | Protocol violation: escalation block not injected. Accept only after adversarially checking the result's assumptions; fix the template before the next delegation. |

Escalation ground rules:

- `hypothesis` is mandatory per question — an escalation is a cheap validation ("am I right
  with A?"), not a work handback ("you decide"). Reject question lists without hypotheses.
- Resume the SAME agent; never re-launch. A new Agent call starts with zero context and
  discards everything the agent already read and built.
- Three `needs-guidance` rounds from the same agent means the brief was under-specified:
  stop the ping-pong, reabsorb or re-delegate with a fuller brief.
- The orchestrator is the filter: the user only sees questions that neither the sub-agent nor
  the orchestrator can decide.

## 5. Model assignments (Agent `model` parameter)

This table applies only to Agent tool calls (not the main session model). If a task is
missing, use `default`. No Opus access? Substitute `sonnet` and continue.

| Task    | Model  | Reason                                     |
| ------- | ------ | ------------------------------------------ |
| explore | sonnet | Reads code, structural - not architectural |
| propose | opus   | Architectural decisions                    |
| spec    | sonnet | Structured writing                         |
| design  | opus   | Architecture decisions                     |
| tasks   | sonnet | Mechanical breakdown                       |
| apply   | sonnet | Implementation                             |
| verify  | opus   | Validation against spec                    |
| archive | haiku  | Copy and close                             |
| default | sonnet | Non-SDD general delegation                 |

## 6. For sub-agents reading this

If you received a task WITHOUT a `## Skills to load before work` heading, before touching code:

1. Read `.claude/skills/REGISTRY.md` to discover the catalog.
2. Match skills by your task's file extensions and action verbs.
3. Read every applicable `SKILL.md` end-to-end (not just the frontmatter).
4. Return `skill_resolution: <fallback status>` and `status:` as the last lines of your
   response so the orchestrator can detect cache loss.

You received concrete role work: do not orchestrate or spawn further agents.
