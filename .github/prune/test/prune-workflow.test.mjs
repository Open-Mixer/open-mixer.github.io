// SPDX-License-Identifier: GPL-3.0-or-later
// prune.yml keeps the newest 2 builds by default (owner, 2026-11-18) and has no co-signing path: the apt index
// carries one signature, the packages key's.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const yml = readFileSync(new URL('../../workflows/prune.yml', import.meta.url), 'utf8')

test('newest defaults to 2', () => {
  const m = yml.match(/ {6}newest:\n(?: {8}.*\n)*? {8}default: '(\d+)'/)
  assert.ok(m, 'no newest input with a default')
  assert.equal(m[1], '2')
})

test('no co-signing key or COSIGN path', () => {
  assert.doesNotMatch(yml, /COSIGN|RPM_GPG_KEY|RPM_GPG_PASSPHRASE/)
})

// The schedule (#35): every cron names a tree in run-inputs.sh, the jobs read the resolved run (never a dispatch
// input a scheduled run does not have), and every select.mjs after the plan repeats the plan's batch.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const runInputs = fileURLToPath(new URL('../run-inputs.sh', import.meta.url))
const resolve = (env) => {
  const r = spawnSync('bash', [runInputs], { encoding: 'utf8', env: { PATH: process.env.PATH, ...env } })
  return { status: r.status, out: Object.fromEntries(r.stdout.split('\n').filter(Boolean).map((l) => l.split(/=(.*)/s).slice(0, 2))), err: r.stderr }
}

test('every cron of the schedule names a tree, the root and staging both, at least an hour apart', () => {
  const crons = [...yml.matchAll(/- cron: '([^']+)'/g)].map((m) => m[1])
  assert.equal(crons.length, 2)
  const trees = crons.map((c) => resolve({ EVENT: 'schedule', SCHEDULE: c }))
  for (const t of trees) assert.equal(t.status, 0, t.err)
  assert.deepEqual(trees.map((t) => t.out.tree).sort(), ['.', 'staging'])
  for (const t of trees) assert.deepEqual([t.out.apply, t.out.newest, t.out.batch, t.out.drop], ['true', '2', '10', ''])
  const hours = crons.map((c) => Number(c.split(' ')[1]))
  assert.ok(Math.abs(hours[0] - hours[1]) >= 1, 'two runs queued together cancel each other in the publish group')
})

test('run-inputs: the tree prefix, dispatch defaults, and refusals', () => {
  assert.deepEqual(resolve({ EVENT: 'schedule', SCHEDULE: '17 5 * * *' }).out.prefix, 'staging/')
  const d = resolve({ EVENT: 'workflow_dispatch', IN_TREE: '.', IN_APPLY: 'false', IN_NEWEST: '2', IN_BATCH: '' })
  assert.equal(d.status, 0, d.err)
  assert.deepEqual(d.out, { tree: '.', prefix: '', apply: 'false', newest: '2', batch: '', drop: '' })
  for (const bad of [{ SCHEDULE: '0 0 * * *', EVENT: 'schedule' }, { IN_TREE: 'devel' }, { IN_TREE: '../rpm' }, { IN_BATCH: '0' },
    { IN_BATCH: 'x' }, { IN_NEWEST: '0' }, { IN_APPLY: 'yes' }, { IN_BATCH: '3', IN_DROP: 'foo@1' }]) {
    assert.equal(resolve({ EVENT: 'workflow_dispatch', ...bad }).status, 1, JSON.stringify(bad))
  }
})

test('the jobs read the resolved run, not the dispatch inputs', () => {
  const uses = [...yml.matchAll(/\$\{\{ inputs\.(\w+) \}\}/g)].map((m) => m[1])
  assert.deepEqual(uses.sort(), ['apply', 'batch', 'drop', 'newest', 'tree'], 'inputs are read once, by run-inputs.sh')
  assert.doesNotMatch(yml, /if: inputs\./)
})

test('every select.mjs after the plan repeats the plan\'s batch and reads the pruned tree', () => {
  const calls = yml.split('\n').filter((l) => l.includes('select.mjs') && l.includes('.self/'))
  assert.equal(calls.length, 3)
  for (const c of calls) {
    assert.match(c, /--batch-from plan\/plan\.json/)
    assert.match(c, /--tree "\$CH"/)
  }
  assert.match(yml, /--batch "\$BATCH" --tree "\$TREE"/)
})

test('a schedule prunes only where the channel is served from, on GitHub', () => {
  // a copy of the repository on another forge runs the same crons: 25 of its 25 newest runs had failed (2026-12-22)
  const cond = (yml.slice(yml.indexOf('\n  plan:\n')).match(/^ {4}if: (.*)$/m) || [])[1]
  assert.ok(cond, 'the plan job has a condition')
  const runs = (event, url) => new Function('github', `return ${cond}`)({ event_name: event, server_url: url })
  assert.equal(runs('schedule', 'https://github.com'), true)
  assert.equal(runs('schedule', 'https://git.example.org'), false)
  assert.equal(runs('workflow_dispatch', 'https://git.example.org'), true)
})
