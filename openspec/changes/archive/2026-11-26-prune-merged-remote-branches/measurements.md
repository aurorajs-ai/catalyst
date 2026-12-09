# Measurements (git, local bare `origin`)

| Command | Case | Exit | Output |
| --- | --- | --- | --- |
| `git ls-remote origin refs/heads/<b>` | branch present | 0 | `<oid>\trefs/heads/<b>` |
| `git ls-remote origin refs/heads/<b>` | branch absent | 0 | empty stdout, empty stderr |
| `git push --force-with-lease=refs/heads/<b>:<oid> origin --delete <b>` | remote head equals `<oid>` | 0 | ` - [deleted]         <b>` |
| same | branch absent | 1 | `error: unable to delete '<b>': remote ref does not exist` |
| same | remote head moved | 1 | ` ! [rejected]        (delete) -> <b> (stale info)` |
| `git pull --ff-only origin main` | local `main` diverged | 128 | `fatal: Not possible to fast-forward, aborting.` (plus hints) |
| `git pull --ff-only origin main` | local `main` behind | 0 | `Fast-forward` |

Conclusion: matches design D1 (the lease alone cannot tell absent from moved, so `ls-remote` is read first; absent is detected by empty stdout, not by exit code) and D4 (`--ff-only` refuses divergence with a non-zero exit and a visible error).
