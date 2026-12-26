// The update bot's gate (`.fleet.toml` `[ratchets_update]`). The bot runs it in a
// fresh worktree with no node_modules, where the clean-tree smoke cannot import
// the bot and every bump reads as NOT CONFIRMED; so install first, then run the
// ratchets.
//
// `node scripts/bump-gate.js <python>`
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const NOT_CONFIRMED = 3

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

const python = process.argv[2]
if (!python) {
  console.error('usage: node scripts/bump-gate.js <python>')
  process.exit(2)
}

if (!existsSync(path.join(root, 'node_modules'))) {
  // No dependency install scripts: the run is unattended, and the smoke stops
  // before anything patch-package or a native build would matter. A shell
  // because npm is `npm.cmd` on Windows.
  const install = spawnSync('npm ci --ignore-scripts --no-audit --no-fund', {
    cwd: root,
    shell: true,
    stdio: 'inherit',
  })
  if (install.status !== 0) {
    console.error(`[bump-gate] NOT CONFIRMED — npm ci exited ${install.status ?? install.signal}`)
    process.exit(NOT_CONFIRMED)
  }
}

const gate = spawnSync(python, ['-m', 'fleet_ratchets.run_ratchets'], { cwd: root, stdio: 'inherit' })
if (gate.error) console.error(`[bump-gate] NOT CONFIRMED — ${gate.error.message}`)
process.exit(gate.status ?? NOT_CONFIRMED)
