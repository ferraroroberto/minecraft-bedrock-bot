# Project Instructions

## This repository

Node.js (ESM) client that authenticates a second Microsoft/Xbox account and joins the owner's Minecraft Bedrock Realm via **[BedrockX](https://github.com/thejfkvis/BedrockX)**, pinned by commit in `package.json`. Not `bedrock-protocol` — that library **cannot connect to this Realm at all**: the Realm has migrated to NetherNet (`NETHERNET_JSONRPC`) and `bedrock-protocol` speaks only RakNet for Realms. Read `docs/why-bedrockx.md` ("Why BedrockX and not `bedrock-protocol`") before touching the connect path. `README.md` has install, run, the gate and an index of `docs/`, which holds the per-feature reference and the hard-won protocol gotchas (`docs/gotchas.md`).

Two hosts: the Windows tower (dev) and the Mac Mini (Apple Silicon, the intended unattended **production** host; the host login is `<user>@<mac-mini-host>`, kept in the owner's private notes, never in this repo). Anything added here must run on both.

### Verification

**The gate is `npm run verify`.** One command, fail-fast, eighteen stages: `node --check` over every `.js` under `src/` and `scripts/` (byte-compile), `node --test` over `test/` (inside the runtime write probe's `--snapshot`/`--probe` pair), then the vendored structure, instruction, doc-refs, static, docs, comment, dead-code, conventions, runtime write, request budget, glossary, personal-data, start-here, port-host, clean-tree and security ratchets (`fleet_ratchets.structure_ratchet`, `fleet_ratchets.instruction_ratchet`, `fleet_ratchets.doc_refs_ratchet`, `fleet_ratchets.static_ratchet`, `fleet_ratchets.docs_ratchet`, `fleet_ratchets.comment_ratchet`, `fleet_ratchets.dead_code_ratchet`, `fleet_ratchets.conventions_ratchet`, `fleet_ratchets.runtime_write_ratchet`, `fleet_ratchets.request_budget_ratchet`, `fleet_ratchets.personal_data_ratchet`, `fleet_ratchets.start_here_ratchet`, `fleet_ratchets.port_host_ratchet`, `fleet_ratchets.clean_tree_ratchet`, `fleet_ratchets.security_ratchet`, Python, so a Python 3.11+ must be on `PATH` or in `.venv`). The static ratchet also needs `npx` and `ruff` importable by that Python (`pip install ruff` into `.venv`). It must exit 0 before anything ships.

**The gate never reaches the Realm and can never be an integration test.** Reaching the Realm needs a live Realm, an invited Microsoft account, an interactive device-code sign-in, and a per-machine token cache that by design never leaves the host — and there is only **one connection per Xbox account, ever**, so a test that connected would kick the real bot with `server_id_conflict`. A green gate means *"nothing pure is broken"*, **not** *"the bot can still reach the Realm"*. **Any change to the connect path still needs a manual `npm run spike` against the live Realm**, with the bot account signed out everywhere else. Never report a connect-path change verified on the gate alone.

Decisions recorded so they are not re-litigated (rationale in issue #8):

- **Test runner: `node --test`**, not vitest — zero new dependencies, native ESM, no config. The fleet repos on vitest all test browser-side DOM modules, which doesn't transfer to a headless CLI, and the dependency tree already carries a single-maintainer GitHub fork (BedrockX) pinned by commit plus a `patch-package` hook, so new dev dependencies are real supply-chain surface.
- **No linter, no type checker.** `node --check` already covers the parse-level ground `ruff` covers in Python; `mypy --strict` has no worthwhile equivalent in plain JS. Revisit when `src/` outgrows a handful of modules.
- **No `scripts/verify-before-ship.ps1`.** PowerShell is unrunnable on the Mac Mini, the host that matters most. `/issue-finish` reads the gate command from this file, so `npm run verify` is fully compatible.
- **No CI, deliberately.** CI is advisory in this fleet and its only documented signal beyond the local gate is an e2e suite — which this repo cannot have (the credential / `server_id_conflict` wall above). If it is ever added, follow the fleet's GitHub Actions CI conventions (pinned `windows-2025` runner, Node-24 action majors, one-trigger-per-commit) and write a `## CI expectations` block at that point — not before.
- **Ratchets, from the pinned `fleet-ratchets` package** (`.venv`, `requirements.txt`). `npm run verify` runs them as stages 3–18 in the order `scripts/gate-ratchets.js` lists and fails on any non-zero exit. Per-repo rule toggles live in each `.fleet.toml` table's comment; the rule, its exit codes and how to fix a hit are in `docs/<name>-ratchet.md`.
  - `[static_ratchet]`: `docs/ratchets/code/static-ratchet.md`. Needs `npx` and `ruff` importable by that Python (`pip install ruff` into `.venv`).
  - `[comment_ratchet]`: `docs/ratchets/code/comment-ratchet.md`.
  - `[docs_ratchet]`: `docs/ratchets/writing/docs-ratchet.md`.
  - `[structure_ratchet]`: `docs/ratchets/code/structure-ratchet.md`.
  - `[instruction_ratchet]`: `docs/ratchets/writing/instruction-ratchet.md`.
  - `[doc_refs_ratchet]`: `docs/ratchets/writing/doc-refs-ratchet.md`.
  - `[dead_code_ratchet]`: `docs/ratchets/code/dead-code-ratchet.md`.
  - `[conventions_ratchet]`: `docs/ratchets/code/conventions-ratchet.md`.
  - `[runtime_write_ratchet]`: `docs/ratchets/safety/runtime-write-ratchet.md`.
  - `[request_budget_ratchet]`: `docs/ratchets/web/request-budget-ratchet.md`.
  - `[personal_data_ratchet]`: `docs/ratchets/safety/personal-data-ratchet.md`.
  - `[glossary_ratchet]`: `docs/ratchets/writing/glossary-ratchet.md`.
  - `[start_here_ratchet]`: `docs/ratchets/writing/start-here-ratchet.md`.
  - `[port_host_ratchet]`: `docs/ratchets/machine/port-host-ratchet.md`.
  - `[clean_tree_ratchet]`: `docs/ratchets/machine/clean-tree-ratchet.md`. Its smoke (`scripts/start-smoke.js`) never reaches the Realm.
  - `[security_ratchet]`: `docs/ratchets/safety/security-ratchet.md`. Semgrep only (an isolated tool on `PATH`): no Python dependencies to audit here.
- **No packet-serialization round-trip tests.** False confidence: the `category: 'message_only'` bug round-tripped through the protocol definition *perfectly* and still made the server drop the connection ~16 s later. The real failure modes here are server-side semantics only a live connection reveals.

### Restart recipe: a foreground CLI, **not** a tray

`npm run spike` is long-lived (it supervises and reconnects, #7) but is still a **foreground process with no service port, no tray, and no `/api/version` endpoint**. The scaffold's tray lifecycle — `tray.bat --restart`, orphan-proof port reclaim by PID, the named-mutex guard — does **not** apply and must not be hand-rolled here. There is no port to reclaim.

To restart: stop it with **Ctrl-C** (or `kill <pid>`, where the PID is in `.secrets/bot.lock`) and start it again. Never a blanket `node`/`taskkill` sweep — that would take down unrelated Node processes on the machine.

The single-instance lock makes this safe: a second start refuses immediately and names the holder rather than fighting it for the one available Xbox session, and a stale lock from a hard kill is reclaimed automatically. **Wait ~30s between stopping and restarting** — the server holds the old session, and a faster restart gets `server_id_conflict` (the supervisor handles this correctly, it just costs a backoff cycle).

## Naming

Before naming anything, read the fleet glossary (`docs/fleet-glossary.md`) and this repo's `GLOSSARY.md`. The glossary ratchet (`fleet_ratchets.glossary_ratchet`) in the gate fails a new use of a word either lists under _Avoid_.
