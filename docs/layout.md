# Layout

The repo's shape is `node` (declared in `.fleet.toml`); the structure ratchet checks it on every `npm run verify`.

```
minecraft-bedrock-bot/
├── src/        # every runtime module, one folder per concern; bot.js is the entry point
├── test/       # node --test files mirroring src/, plus repo-wide checks at the top
├── scripts/    # operator and gate entry points, run through npm scripts
├── patches/    # patch-package patches applied by npm's postinstall
├── docs/       # per-feature reference and protocol gotchas
├── package.json
└── .fleet.toml # shape, vendored components and the ratchet opt-in
```

## `src/`

ES modules grouped by concern, one folder each; only the entry point, `bot.js`, sits at the top. Each file starts with a header comment saying what it owns.

- `bot.js` — wires the supervised bot together and runs it.
- **`connection/`** — entry and supervision: `supervise.js` is the reconnect loop, `connect.js` is one connection attempt, and `backoff.js`, `lock.js`, `faults.js`, `region.js`, `version.js`, `errors.js`, `disconnect-reasons.js` and `session-end.js` hold the pure pieces they depend on.
- **`diagnostics/`** — connection diagnostics: `probe.js` (handshake breadcrumbs), `log.js`, `protocol-packets.js`, `recorder.js` (opt-in packet trace).
- **`world/`** — the world model: `world.js` (packet-in, state-out reducer), `observation.js` (the bounded view the model sees), `blocks.js` (measured ids), `formatting.js`.
- **`actions/`** — `actions.js` (the fixed vocabulary), `safety.js` (the envelope applied below the model), `perform-action.js` (the single gate from named action to packet), `movement.js`.
- **`decision/`** — the decision loop: `decision-loop.js`, `goals.js`, `farm.js`, `prompt.js`, `model-reply.js`, `model-client.js` (the only module that knows the model is reached over HTTP), `fake-world.js` (the in-memory simulator the tests drive).

A new module goes in the folder whose concern it serves, with a name that states what it does; its test goes in the matching folder under `test/`.

## `test/`

`node --test` files named `<module>.test.js`, the Node convention the `node` shape accepts as is, in folders that mirror `src/`. `decision/scripted-model.js` is a shared helper, not a test. The files directly in `test/` check the repo itself or the whole process: `comment-doc-refs`, `docs-no-pending-issue-refs`, `gate-ratchets`, `no-duplicated-ratchet-stage-breakdown`, `process-exit` and `static-stream-error-handling`.

## `scripts/`

`verify.js` is the gate (`npm run verify`); `gate-ratchets.js` holds the ordered list of ratchet stages it runs, the one place that order lives, so `test/gate-ratchets.test.js` can check each stage has an enabled `.fleet.toml` table. `start-smoke.js` is the offline start the clean-tree ratchet runs; `bump-gate.js` is the gate the ratchet update bot runs in its temporary worktree. `connect-spike.js`, `llm-hub-check.js`, `trace-stats.js` and `mine-farm-ids.js` are operator tools behind the other npm scripts. Each `<name>_ratchet.py` is a vendored ratchet, copied byte-for-byte from project-scaffolding and recorded with its commit in `.fleet.toml` `[vendored]`; change it there, never here. What each one checks and which baseline file it reads is in `.fleet.toml`'s per-table comment, one per ratchet.

## `docs/`

One reference file per feature or protocol topic, indexed from the README.

## `patches/`

Holds `bedrockx+<version>.patch`, which patch-package applies to the pinned BedrockX dependency on `npm install`. The patch is required on macOS, so it ships in the repo. The `node` shape has this folder and takes `.patch` files in it only.

## The ratchet baseline

`.structure-ratchet-baseline.json` is empty: no function is over 100 lines, no file is over 1,000 lines and no directory is past 40 modules, so any new breach fails the gate. Baselining one needs `--allow-additions`, which shows in review; split the function instead.
