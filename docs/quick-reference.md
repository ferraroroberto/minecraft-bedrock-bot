# Quick reference: how the bot works

A headless Node.js client that signs in as a second Microsoft/Xbox account, joins the owner's Minecraft Bedrock Realm through BedrockX, supervises its own reconnects and tracks a queryable snapshot of the world. An LLM decision loop and a safety-gated action vocabulary sit above the connection as an offline API. The owner runs it; nobody else needs to. Installing it: [start-here.md](start-here.md).

## Processes

| Process | Started by | Does |
|---|---|---|
| `npm run spike` | the operator, in a foreground terminal | connects, supervises and reconnects, and logs to stdout until Ctrl-C |

There is no tray, service or background worker. The bot runs once per machine, guarded by a lock file, and only one machine at a time can be connected.

## Ports

| Port | Serves | Notes |
|---|---|---|
| none | the bot listens on no port | `LLM_BASE_URL` (default the local hub on 8000) is an outbound client setting used by `npm run hub-check`, not a service of this repo |

## Where state lives

| State | Location | Kept across an update |
|---|---|---|
| settings | `.env` (sample: `.env.example`) | yes, gitignored |
| Xbox sign-in token cache | `.secrets/xbox-auth/` | yes, per machine, never committed or copied |
| single-instance lock | `.secrets/bot.lock` (holds the PID) | yes; a stale one is reclaimed on the next start |
| packet trace | the path in `RECORD_PACKETS`, off when blank | yes |
| logs | stdout only | not kept; redirect it if a record is wanted |
| dependencies | `node_modules/` | per machine, rebuilt by `npm install` |

`BOT_SECRETS_DIR` moves `.secrets/` elsewhere.

## Restart matrix

| You changed | Restart |
|---|---|
| a module under `src/` or `scripts/connect-spike.js` | the bot: Ctrl-C (or `kill <pid>` with the PID from `.secrets/bot.lock`), wait about 30 seconds, `npm run spike` |
| `.env` | the bot, the same way: it reads `.env` once at start |
| `package.json`, `package-lock.json` or `patches/` | `npm install`, then restart the bot |
| `docs/`, `test/` or the gate scripts | nothing |

Never sweep `node` processes. The 30-second wait is the time the Realm takes to release the old session; a faster restart gets `server_id_conflict`, which the supervisor then backs off from.

There is no version endpoint: the process runs the `src/` it loaded when it started, so a restart is the only way to be sure a change is live. Any change to the connect path also needs a manual `npm run spike` against the live Realm; the gate cannot reach it.

## Go deeper

- [why-bedrockx.md](why-bedrockx.md): why the bot uses BedrockX and not `bedrock-protocol`.
- [connect-and-supervision.md](connect-and-supervision.md): the stage ladder, backoff, the lock and the exit codes.
- [gotchas.md](gotchas.md): protocol and library traps.
- [world-state-and-recorder.md](world-state-and-recorder.md): the world snapshot and the packet recorder.
- [actions-and-safety.md](actions-and-safety.md) and [decision-loop.md](decision-loop.md): the action vocabulary and the LLM loop.
- [setup-and-machines.md](setup-and-machines.md): per-machine rules and the BedrockX patch.
- [layout.md](layout.md): where code goes.
