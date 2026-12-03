// SPDX-License-Identifier: GPL-3.0-or-later
// The scheduled prune (#35): a small batch of packages per run, oldest first, and the newest builds never deleted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parsePrimary, pickBatch, selectRepo, newestDeleted } from '../prune.mjs';

const select = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'select.mjs');
const rpm = (name, ver, built, src = name) => `<package type="rpm"><name>${name}</name><arch>noarch</arch><version epoch="0" ver="${ver}" rel="1.fc45"/>
<time file="${built}" build="${built}"/><size package="10" installed="1" archive="1"/><location href="${name}-${ver}-1.fc45.noarch.rpm"/>
<format><rpm:sourcerpm>${src}-${ver}-1.fc45.src.rpm</rpm:sourcerpm></format></package>`;

// four builds each of mmm (built 2001..) and zzz (built 1001..: older by build time, later by name), two of kept
const primary = [
  ...['1', '2', '3', '4'].map((v, i) => rpm('mmm', v, 2001 + i)),
  ...['1', '2', '3', '4'].map((v, i) => rpm('zzz', v, 1001 + i)),
  ...['1', '2'].map((v, i) => rpm('kept', v, 5001 + i)),
].join('\n');

function tree(dir = fs.mkdtempSync(path.join(os.tmpdir(), 'batch-'))) {
  const rd = path.join(dir, 'rpm/fedora/45/noarch/repodata');
  fs.mkdirSync(rd, { recursive: true });
  fs.writeFileSync(path.join(rd, 'repomd.xml'), '<repomd><data type="primary"><location href="repodata/primary.xml"/></data></repomd>');
  fs.writeFileSync(path.join(rd, 'primary.xml'), `<metadata>${primary}</metadata>`);
  fs.writeFileSync(path.join(dir, 'keep.yml'), 'keep:\n');
  return dir;
}
const run = (dir, ...extra) => spawnSync('node', [select, '--keep', path.join(dir, 'keep.yml'), '--tree', dir, '--newest', '2', ...extra], { encoding: 'utf8' });

test('parsePrimary reads the build time', () => {
  const [p] = parsePrimary(`<metadata>${rpm('foo', '1', 1234)}</metadata>`, 'fedora/45', 'noarch');
  assert.equal(p.built, 1234);
  const [q] = parsePrimary(`<metadata>${rpm('foo', '1', 1).replace(/<time [^>]*\/>/, '')}</metadata>`, 'fedora/45', 'noarch');
  assert.equal(q.built, 0, 'no time element: 0, never NaN');
});

test('pickBatch: the package names whose deletions are oldest, capped; a deb takes its source package\'s rpm age', () => {
  const rows = [
    { format: 'rpm', name: 'b-devel', arch: 'x86_64', source: 'b-1-1.src.rpm', built: 300 },
    { format: 'rpm', name: 'a', arch: 'noarch', source: 'a-1-1.src.rpm', built: 200 },
    { format: 'deb', name: 'libc0', arch: 'amd64', source: 'c', built: 0 },
    { format: 'deb', name: 'd', arch: 'amd64', source: 'd', built: 0 },
  ];
  const all = [...rows, { format: 'rpm', name: 'c', arch: 'x86_64', source: 'c-9-1.src.rpm', built: 100 }];
  assert.deepEqual(pickBatch(rows, 10, all), ['libc0', 'a', 'b-devel', 'd']);
  assert.deepEqual(pickBatch(rows, 2, all), ['libc0', 'a']);
});

test('selectRepo batch: outside the batch stays, and a build of the batch a staying package needs stays too', () => {
  // app 1..4 requires lib = its own version exactly; lib is a source of its own, older by build time
  const app = (v, t) => rpm('app', v, t).replace('</package>', '').replace('<format>', `<format><rpm:requires><rpm:entry name="lib" flags="EQ" epoch="0" ver="${v}" rel="1.fc45"/></rpm:requires>`) + '</package>';
  const pkgs = parsePrimary(`<metadata>${['1', '2', '3', '4'].map((v, i) => app(v, 100 + i) + rpm('lib', v, 10 + i)).join('')}</metadata>`, 'fedora/45', 'noarch');
  const full = selectRepo(pkgs, [], { newest: 2 });
  assert.deepEqual(full.delete.map((r) => r.name + r.version).sort(), ['app1-1.fc45', 'app2-1.fc45', 'lib1-1.fc45', 'lib2-1.fc45']);
  const r = selectRepo(pkgs, [], { newest: 2, batch: { names: new Set(['lib']), why: 'later' } });
  assert.deepEqual(r.delete, [], 'lib 1 and 2 are needed by app 1 and 2, which stay: nothing of the batch can go yet');
  assert.ok(r.keep.filter((x) => x.name === 'app').every((x) => x.reason === 'later' || /newest/.test(x.reason)));
  const both = selectRepo(pkgs, [], { newest: 2, batch: { names: new Set(['lib', 'app']), why: 'later' } });
  assert.deepEqual(both.delete.map((x) => x.name + x.version).sort(), ['app1-1.fc45', 'app2-1.fc45', 'lib1-1.fc45', 'lib2-1.fc45']);
});

test('cli: --batch 1 deletes the oldest package only, names it, and --batch-from repeats that batch', () => {
  const dir = tree();
  const full = run(dir, '--json', path.join(dir, 'full.json'));
  assert.equal(full.status, 0, full.stderr);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'full.json'))).delete.map((r) => r.name).sort(), ['mmm', 'mmm', 'zzz', 'zzz']);
  const one = run(dir, '--batch', '1', '--json', path.join(dir, 'plan.json'));
  assert.equal(one.status, 0, one.stderr);
  const plan = JSON.parse(fs.readFileSync(path.join(dir, 'plan.json')));
  assert.deepEqual(plan.batch, { size: 1, names: ['zzz'], held: [] }, 'zzz is older by build time, though later by name');
  assert.deepEqual(plan.delete.map((r) => r.file).sort(), ['noarch/zzz-1-1.fc45.noarch.rpm', 'noarch/zzz-2-1.fc45.noarch.rpm']);
  assert.match(one.stdout, /batch: 1 of the 2 package\(s\) with something to delete, oldest first \(batch of 1; [^)]*\): zzz/);
  assert.match(one.stdout, /keep {3}2-1\.fc45 .*not in this run's batch of 1/);
  const again = run(dir, '--batch-from', path.join(dir, 'plan.json'), '--json', path.join(dir, 'again.json'));
  assert.equal(again.status, 0, again.stderr);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'again.json'))).delete, plan.delete);
  // --expect-clean with the batch: not clean before the batch is gone
  assert.equal(run(dir, '--batch-from', path.join(dir, 'plan.json'), '--expect-clean').status, 1);
  fs.rmSync(dir, { recursive: true });
});

test('cli: --batch refuses nonsense and drop mode', () => {
  const dir = tree();
  for (const b of ['0', '-1', 'x', '1.5']) assert.equal(run(dir, '--batch', b).status, 2, b);
  assert.match(run(dir, '--batch', '1', '--drop', 'zzz@1').stderr, /give one of them/);
  fs.rmSync(dir, { recursive: true });
});

test('newestDeleted names a deletion among the newest builds, per architecture, and spares an exempt one', () => {
  const pkgs = parsePrimary(`<metadata>${primary}</metadata>`, 'fedora/45', 'noarch');
  const file = (n, v) => `noarch/${n}-${v}-1.fc45.noarch.rpm`;
  assert.deepEqual(newestDeleted(pkgs, new Set([file('zzz', '1'), file('zzz', '2')]), 2), []);
  assert.deepEqual(newestDeleted(pkgs, new Set([file('zzz', '3'), file('kept', '1')]), 2), [
    'fedora/45 kept 1-1.fc45 (noarch): one of the newest 2 builds for noarch',
    'fedora/45 zzz 3-1.fc45 (noarch): one of the newest 2 builds for noarch',
  ]);
  assert.deepEqual(newestDeleted(pkgs, new Set([file('zzz', '3')]), 2, new Set(['zzz 3-1.fc45'])), []);
  assert.deepEqual(newestDeleted(pkgs, new Set([file('zzz', '2')]), 3).length, 1, 'newest 3: the second oldest of four is kept');
});

test('newestDeleted: a duplicate file of a kept build may go, the last file of it may not', () => {
  const dup = `<metadata>${rpm('dup', '1', 1)}${rpm('dup', '2', 2)}${rpm('dup', '2', 3).replace('href="dup-2', 'href="again/dup-2')}</metadata>`;
  const pkgs = parsePrimary(dup, 'fedora/44', 'noarch');
  assert.deepEqual(newestDeleted(pkgs, new Set(['noarch/again/dup-2-1.fc45.noarch.rpm']), 2), []);
  assert.deepEqual(newestDeleted(pkgs, new Set(['noarch/again/dup-2-1.fc45.noarch.rpm', 'noarch/dup-2-1.fc45.noarch.rpm']), 2), ['fedora/44 dup 2-1.fc45 (noarch): one of the newest 2 builds for noarch']);
});

test('cli: a batch package held by a staying dependent does not count; the next oldest joins', () => {
  const app = (v, t) => rpm('app', v, t).replace('<format>', `<format><rpm:requires><rpm:entry name="lib" flags="EQ" epoch="0" ver="${v}" rel="1.fc45"/></rpm:requires>`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'batch-held-'));
  const rd = path.join(dir, 'rpm/fedora/45/noarch/repodata');
  fs.mkdirSync(rd, { recursive: true });
  fs.writeFileSync(path.join(rd, 'repomd.xml'), '<repomd><data type="primary"><location href="repodata/primary.xml"/></data></repomd>');
  fs.writeFileSync(path.join(rd, 'primary.xml'), `<metadata>${['1', '2', '3', '4'].map((v, i) => app(v, 100 + i) + rpm('lib', v, 10 + i)).join('')}</metadata>`);
  fs.writeFileSync(path.join(dir, 'keep.yml'), 'keep:\n');
  const r = run(dir, '--batch', '1', '--json', path.join(dir, 'plan.json'));
  assert.equal(r.status, 0, r.stderr);
  const plan = JSON.parse(fs.readFileSync(path.join(dir, 'plan.json')));
  assert.deepEqual(plan.batch, { size: 1, names: ['lib', 'app'], held: [] }, 'lib alone deletes nothing: app joins, and both go');
  assert.deepEqual(plan.delete.map((x) => x.name + x.version).sort(), ['app1-1.fc45', 'app2-1.fc45', 'lib1-1.fc45', 'lib2-1.fc45']);
  fs.rmSync(dir, { recursive: true });
});
