// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
//
//   node --test .github/prune/test/
//
// The kept-install checks (dnf and apt, one job per published cell) judge the PLAN before anything is pushed: they
// install every kept version from the channel as it is served, with the plan's deletions masked (expect.mjs mask
// lines: dnf excludes, apt pins at -1), and the rpm and deb jobs, the deb one being the push, need them green. On
// 2026-12-04 (run 47380947702) they ran after the push, so production served a prune whose fc45 aarch64 and trixie
// arm64 checks then failed, and the coordinator had to revert it (fbbd744a).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const workflow = fs.readFileSync(path.join(here, '..', '..', 'workflows', 'prune.yml'), 'utf8');

const jobs = new Map(workflow.split(/\n(?=  [\w-]+:\n)/).filter((b) => /^ {2}[\w-]+:\n/.test(b)).map((b) => [b.match(/^ {2}([\w-]+):/)[1], b]));
const needsOf = (job) => {
  const m = (jobs.get(job) || '').match(/^ {4}needs: (\[[^\]]*\]|\S+)/m);
  return m ? m[1].replace(/[[\]\s]/g, '').split(',') : [];
};

test('the kept-install checks need only the plan, and both apply jobs need the checks green', () => {
  for (const v of ['verify-dnf', 'verify-apt']) {
    assert.ok(jobs.has(v), v);
    assert.deepEqual(needsOf(v), ['plan'], `${v} runs on the plan, before rpm and deb`);
    // the plan's own tree, never main after a push
    assert.match(jobs.get(v), /ref: \$\{\{ needs\.plan\.outputs\.sha \}\}/, `${v} checks out the planned commit`);
    assert.match(jobs.get(v), /expect\.mjs --plan plan\/plan\.json/, v);
    assert.match(jobs.get(v), /\bmask\)/, `${v} reads the mask lines`);
  }
  for (const a of ['rpm', 'deb']) {
    assert.ok(needsOf(a).includes('verify-dnf') && needsOf(a).includes('verify-apt'), `${a} needs both checks: ${needsOf(a)}`);
    const cond = (jobs.get(a).match(/^ {4}if: (.*)$/m) || [])[1] || '';
    for (const v of ['verify-dnf', 'verify-apt']) assert.match(cond, new RegExp(`needs\\.${v}\\.result == 'success'`), `${a}: ${cond}`);
  }
  // the push is the deb job's: no check of the channel waits for it any more
  for (const [name, body] of jobs) if (/expect\.mjs/.test(body)) assert.ok(!needsOf(name).includes('deb') && !needsOf(name).includes('rpm'), name);
});
