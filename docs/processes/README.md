# Process catalog

> Current-state catalog of the business processes of each bounded context: the business ends
> it reaches and the guided actions that lead to each one, as identifiers. Complementary to the manual (narrative) and to the business rules
> (laws).

## Where each piece lives

| File | What it is |
| --- | --- |
| `blueprint/<bc>/processes.yaml` | The processes of one bounded context. |
| `blueprint/<bc>/manual/` | The narrative of each process, marked with `<!-- process: <id> -->`. |
| `blueprint/<bc>/business-rules/` | The laws that limit a process, cited by id from the catalog. |
| `blueprint/<bc>/CONTEXT.md` | Developer context only; it holds no processes or rules. |

## How to operate it

| Command | Function |
| --- | --- |
| `pnpm processes:validate` | Validates every catalog (schema, ids, actions, rule references). |
| `pnpm manual:compile` | Checks the manual marker of every `active` process. |
| `/processes:check [args]` | Judges whether a branch, pull request or working tree changes a process. |
| `/processes:document <bc>` | Drafts the catalog of a bounded context and migrates its `CONTEXT.md`. |

## Where to keep reading

- Format, lifecycle, what belongs in a process, how to judge a diff, anti-patterns →
  [`.claude/skills/catalyst-processes-guard/SKILL.md`](../../.claude/skills/catalyst-processes-guard/SKILL.md).
- How the manual narrates a process →
  [`.claude/skills/catalyst-user-manual/SKILL.md`](../../.claude/skills/catalyst-user-manual/SKILL.md).
- The parallel catalog of business rules → [`docs/business-rules/README.md`](../business-rules/README.md).
