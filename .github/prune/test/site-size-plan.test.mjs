// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
//
// The dry run of the 2026-12-04 cut: every devel/* file goes, a tree's plan deletions go, everything else stays,
// and a site still above the limit after the cut fails it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const tool = fileURLToPath(new URL('../site-size-plan.mjs', import.meta.url));
const MiB = 1024 * 1024;

function run(listing, plan, limit) {
  const dir = mkdtempSync(join(tmpdir(), 'site-size-'));
  try {
    writeFileSync(join(dir, 'listing.txt'), listing.map(([b, p]) => `${b} ${p}`).join('\n') + '\n');
    writeFileSync(join(dir, 'plan.json'), JSON.stringify(plan));
    const r = spawnSync(process.execPath, [tool, '--listing', join(dir, 'listing.txt'), '--plan', `staging/=${join(dir, 'plan.json')}`,
      '--limit-mib', String(limit), '--delete-list', join(dir, 'devel.txt')], { encoding: 'utf8' });
    return { ...r, devel: readFileSync(join(dir, 'devel.txt'), 'utf8').split('\n').filter(Boolean) };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

const listing = [
  [300 * MiB, 'devel/devel-wave-x/rpm/fedora/45/x86_64/a-1.0-1.fc45.x86_64.rpm'],
  [200 * MiB, 'staging/rpm/fedora/45/x86_64/b-1.0-1.fc45.x86_64.rpm'],
  [100 * MiB, 'staging/rpm/fedora/45/x86_64/b-2.0-1.fc45.x86_64.rpm'],
  [100 * MiB, 'staging/rpm/fedora/45/x86_64/b-3.0-1.fc45.x86_64.rpm'],
  [50 * MiB, 'docs/index.html'],
];
const plan = { delete: [{ path: 'rpm/fedora/45/x86_64/b-1.0-1.fc45.x86_64.rpm' }], orphans: [], missingPins: [], refused: [], uninstallable: [] };

test('devel goes whole, the plan deletions go, the rest stays; under the limit it passes', () => {
  const r = run(listing, plan, 300);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /site: 750\.0 MiB before, 250\.0 MiB after, 2 file\(s\) and 500\.0 MiB deleted/);
  assert.match(r.stdout, /^DELETE \d+ staging\/rpm\/fedora\/45\/x86_64\/b-1\.0-1/m);
  assert.doesNotMatch(r.stdout, /DELETE \d+ (staging\/rpm\/fedora\/45\/x86_64\/b-[23]|docs)/);
  assert.deepEqual(r.devel, ['devel/devel-wave-x/rpm/fedora/45/x86_64/a-1.0-1.fc45.x86_64.rpm']);
});

test('a site still above the limit after the cut fails the run, naming the size', () => {
  const r = run(listing, plan, 200);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /250\.0 MiB after the cut is above the 200 MiB limit/);
});
