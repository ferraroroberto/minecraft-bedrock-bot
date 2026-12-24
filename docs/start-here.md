# Start here: install and run the bot

This page takes the bot from a fresh clone to a connected session on the owner's Minecraft Bedrock Realm, one step at a time. Each step has a command, a check that it worked, and what to do if it did not. How the bot works once it runs: [quick-reference.md](quick-reference.md). Per-machine rules and the dependency patch: [setup-and-machines.md](setup-and-machines.md).

## 1. Check the prerequisites

You need `git`, Node.js with `npm` (Node 24 on Windows and Node 26 on the Mac Mini are the verified versions), and a Microsoft account for the bot that is not the owner's own. Python 3.11 or newer is needed only for the Gate in step 6.

```bash
git --version
node --version
npm --version
```

- **Check:** all three print a version.
- **If it fails:** install the missing tool (Node from nodejs.org, or `brew install node` on macOS), open a new terminal and run the check again.

## 2. Clone and install

```bash
git clone <repository-url>
cd <cloned-folder>
npm install
```

`npm install` runs a `postinstall` hook that applies the BedrockX patch. Never pass `--ignore-scripts`: the patch is required on macOS.

- **Check:** `npm install` exits 0, and `node --test test/connection/version.test.js` passes all its tests, which includes the one that asserts the patch is applied.
- **If it fails:** a failing patch step names the hunk that did not apply, usually because `node_modules/` was copied from another machine. Delete `node_modules/` on this machine and run `npm install` again. `node_modules/` is never shared between Windows and macOS.

## 3. Configure

Create `.env` from the sample and set the bot's display name. Leave `REALM_ID` blank for now.

```bash
cp .env.example .env
```

On Windows PowerShell use `Copy-Item .env.example .env`.

- **Check:** `.env` exists and holds a `BOT_USERNAME=` line and an empty `REALM_ID=` line. Never print a value that is not one of these two.
- **If it fails:** the sample is `.env.example` in the repo root; copy it again. `.env` is gitignored and is never committed.

## 4. Invite the bot to the Realm (human)

The owner opens Minecraft, then the Realm's settings, and invites the bot's Microsoft account. Then someone signs into Minecraft once as the bot account and accepts the invite. Nothing in this repo can do this step.

- **Check:** the bot account's Minecraft client lists the Realm under its Realms.
- **If it fails:** the first run of step 5 stops with a "not a Realm member" exit (code 1). Repeat the invite and accept it before trying again.

## 5. Start the bot and sign in (human)

Sign the bot account out of Minecraft everywhere first: only one connection per Xbox account can exist, and a second one is kicked with `server_id_conflict`.

```bash
npm run spike
```

On the first run a Microsoft device-code URL and a one-time code are printed. The owner opens the URL in any browser and signs in as the bot account. The token is cached in `.secrets/xbox-auth/` on this machine and never leaves it. The run also prints the Realms the account can reach: copy the target Realm's ID into `REALM_ID` in `.env`, then stop the bot with Ctrl-C and start it again.

- **Check:** the log reaches `connected — spawned and initialized` and stays up. The healthy sequence of log lines is in [connect-and-supervision.md](connect-and-supervision.md).
- **If it fails:** the log names the stage where the connect stopped. Exit code 2 means another instance holds `.secrets/bot.lock` on this machine; exit code 1 is a failure that retrying cannot fix (expired sign-in, a client version the Realm rejects, not a member), and the log says what to do. After stopping a running bot, wait about 30 seconds before starting it again.

## 6. Optional: run the Gate

```bash
npm run verify
```

The gate never reaches the Realm and does not prove the bot can connect. It needs Python 3.11 or newer on `PATH` or in `.venv`, and `pip install ruff` into that Python for the static stage.

- **Check:** the last line reads `[verify] OK` and the command exits 0.
- **If it fails:** the failing stage names itself and prints the rule it broke. A stage that reports `not confirmed` is a missing tool (Python, `npx` or `ruff`), not a pass.

## Next

- How the bot works behind the log: [quick-reference.md](quick-reference.md).
- Moving to another machine, and what the BedrockX patch contains: [setup-and-machines.md](setup-and-machines.md).

## For an agent

Work the steps in order and run each success check before the next step. Stop and ask the owner at every step marked **human**: step 4 (the Realm invite) and step 5 (the Microsoft sign-in and the Realm choice). Never run `npm run spike` yourself: it takes the bot account's only connection and would kick the live bot. Never invent a secret, never write a value into `.env` the owner has not given, never copy `.secrets/` or `node_modules/` between machines, and never delete a file to get past a failed step.
