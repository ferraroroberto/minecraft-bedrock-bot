// The disposable start the clean-tree ratchet runs: boots the real entry point
// against a scratch secrets folder whose lock is already held, so it stops
// before any credential, account or network use.
//
// `node scripts/start-smoke.js <empty-folder>`
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { EXIT } from '../src/connection/supervise.js'

const scriptsDir = path.dirname(fileURLToPath(import.meta.url))

// No default: an unlocked secrets folder would let the child go on to the Realm.
const secretsDir = process.argv[2]
if (!secretsDir) {
  console.error('usage: node scripts/start-smoke.js <empty-folder>')
  process.exit(2)
}

// `wx` never overwrites a lock a real bot holds.
writeFileSync(path.join(secretsDir, 'bot.lock'), String(process.pid), { flag: 'wx' })

const child = spawnSync(process.execPath, [path.join(scriptsDir, 'connect-spike.js')], {
  env: { ...process.env, BOT_SECRETS_DIR: path.resolve(secretsDir) },
  stdio: 'inherit',
  timeout: 30_000,
})

if (child.status !== EXIT.LOCK_HELD) {
  console.error(`[start-smoke] FAILED — expected exit ${EXIT.LOCK_HELD} (lock held), got ${child.status ?? child.signal}`)
  process.exit(1)
}
