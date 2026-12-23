// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
//
//   node --test .github/prune/test/
//
// The kept set is the newest 2 builds of every package per cell PLUS the transitive closure of what each kept build
// requires (rpm Requires from primary.xml, deb Depends and Pre-Depends from Packages), resolved in the kept build's own
// cell; a build kept only for the closure says whose: "kept for <pkg>-<version> (<arch>)". The case is production's
// on 2026-12-04 (prune run 47380947702, reverted by fbbd744a): plugin-qualify 0.20.3 is the newest plugin-qualify
// fedora/45 aarch64 has, and it requires omx-clap-core, omx-clap-host >= 0.31.2 < 0.32 and plugin-hostd >= 0.20.3
// < 0.21, none of them among their packages' newest 2.
//
// The second half is the state the tree is in since the drop of 2026-11-25 (run 45700553244, 1a3db795, a drop whose
// --cells left aarch64 unjudged): the aarch64 cell still serves omx-clap-host, but no build in plugin-qualify 0.20.3's
// range. Nothing can keep what is not there; the plan names the build as already uninstallable, with the requirement
// no build of its cell satisfies, instead of passing it as "from the distribution". A name the cell does not serve
// at all stays the distribution's to the model, even when another architecture serves it (libjack-jackd2-0 is ours
// on trixie arm64 and Debian's on amd64); the kept-install checks, before the push, are the authority on those.
import { test } from 'node:test';
import { scratch } from './scratch.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const select = path.join(here, '..', 'select.mjs');
const expectMjs = path.join(here, '..', 'expect.mjs');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// one rpm as createrepo writes it; requires are dnf's own strings, a rich "(a >= 1 with a < 2)" as one name
function rpmPkg(name, ver, arch, requires = []) {
  const rel = '1.fc45';
  return `<package type="rpm">
  <name>${name}</name>
  <arch>${arch}</arch>
  <version epoch="0" ver="${ver}" rel="${rel}"/>
  <location href="${name}-${ver}-${rel}.${arch}.rpm"/>
  <format>
    <rpm:sourcerpm>${name}-${ver}-${rel}.src.rpm</rpm:sourcerpm>
    <rpm:provides><rpm:entry name="${name}" flags="EQ" epoch="0" ver="${ver}" rel="${rel}"/></rpm:provides>
    <rpm:requires>
      <rpm:entry name="libc.so.6()(64bit)"/>
${requires.map((r) => `      <rpm:entry name="${esc(r)}"/>`).join('\n')}
    </rpm:requires>
  </format>
</package>`;
}
const primary = (pkgs) => `<?xml version="1.0"?>\n<metadata xmlns:rpm="http://linux.duke.edu/metadata/rpm">\n${pkgs.join('\n')}\n</metadata>\n`;
const debPkg = (name, version, arch, depends) => [
  `Package: ${name}`, `Architecture: ${arch}`, `Version: ${version}`, `Filename: ./${arch}/${name}_${version}_${arch}.deb`,
  ...(depends ? [`Depends: ${depends}`] : []), `Description: ${name}`,
].join('\n');

const range = (name, lo, hi) => `(${name} >= ${lo} with ${name} < ${hi})`;
const QUALIFY_0_20_3 = [range('omx-clap-core', '0.31.2', '0.32'), range('omx-clap-host', '0.31.2', '0.32'), range('plugin-hostd', '0.20.3', '0.21')];

// the channel as production held it before the prune: every dependency of plugin-qualify 0.20.3 still served, one
// of them (omx-clap-core 0.31.2) itself requiring an old libomx-domain, so the closure is transitive
function servedBefore() {
  const aarch64 = [
    ...['0.31.2', '0.37.0', '0.38.1'].map((v) => rpmPkg('omx-clap-core', v, 'aarch64', v === '0.31.2' ? [range('libomx-domain', '0.1', '0.2')] : [])),
    ...['0.31.2', '0.37.0', '0.38.1'].map((v) => rpmPkg('omx-clap-host', v, 'aarch64')),
    ...['0.20.3', '0.22.0', '0.23.9'].map((v) => rpmPkg('plugin-hostd', v, 'aarch64')),
    ...['0.1.4', '0.1.5', '0.2.0', '0.2.1'].map((v) => rpmPkg('libomx-domain', v, 'aarch64')),
    rpmPkg('plugin-qualify', '0.20.3', 'aarch64', QUALIFY_0_20_3),
  ];
  const x86 = [
    ...['0.37.0', '0.38.1'].map((v) => rpmPkg('omx-clap-core', v, 'x86_64')),
    ...['0.37.0', '0.38.1'].map((v) => rpmPkg('omx-clap-host', v, 'x86_64')),
    ...['0.22.0', '0.23.9'].map((v) => rpmPkg('plugin-hostd', v, 'x86_64')),
    rpmPkg('plugin-qualify', '0.21.3', 'x86_64', [range('plugin-hostd', '0.23', '0.24')]),
  ];
  const trixie = [
    ...['0.20.3', '0.22.0', '0.23.9'].map((v) => debPkg('plugin-hostd', v, 'arm64')),
    ...['0.22.0', '0.23.9'].map((v) => debPkg('plugin-hostd', v, 'amd64')),
    debPkg('plugin-qualify', '0.20.3', 'arm64', 'plugin-hostd (>= 0.20.3~), plugin-hostd (<< 0.21~)'),
    debPkg('plugin-qualify', '0.21.3', 'amd64', 'plugin-hostd (>= 0.23~), plugin-hostd (<< 0.24~)'),
  ];
  return { aarch64, x86_64: x86, trixie };
}

// the channel as it is since the 2026-11-25 drop: the aarch64 cell lost omx-clap-core, plugin-hostd and every
// omx-clap-host in plugin-qualify 0.20.3's range; x86_64 still serves the names. trixie: libjack-jackd2-0 is served
// for arm64 alone, and the amd64 omx-clap-host takes Debian's
function servedNow() {
  return {
    aarch64: [
      ...['0.36.0', '0.37.0', '0.38.1'].map((v) => rpmPkg('omx-clap-host', v, 'aarch64')),
      rpmPkg('plugin-qualify', '0.20.3', 'aarch64', QUALIFY_0_20_3),
    ],
    x86_64: [
      ...['0.37.0', '0.38.1'].map((v) => rpmPkg('omx-clap-core', v, 'x86_64')),
      ...['0.37.0', '0.38.1'].map((v) => rpmPkg('omx-clap-host', v, 'x86_64')),
      ...['0.22.0', '0.23.9'].map((v) => rpmPkg('plugin-hostd', v, 'x86_64')),
    ],
    trixie: [
      debPkg('plugin-hostd', '0.23.9', 'amd64'),
      debPkg('libjack-jackd2-0', '1.9.22~dfsg-4omx1', 'arm64'),
      ...['amd64', 'arm64'].map((a) => debPkg('omx-clap-host', '0.38.1', a, 'libjack-jackd2-0 (>= 1.9.10+20150825) | libjack-0.125')),
    ],
  };
}

function channel(served) {
  const dir = scratch('prune-closure-');
  const tree = path.join(dir, 'channel');
  for (const d of ['aarch64', 'x86_64']) {
    const xml = primary(served[d]);
    const r = path.join(tree, 'rpm/fedora/45', d, 'repodata');
    fs.mkdirSync(r, { recursive: true });
    fs.writeFileSync(path.join(r, 'primary.xml'), xml);
    fs.writeFileSync(path.join(r, 'repomd.xml'), '<repomd><data type="primary"><location href="repodata/primary.xml"/></data></repomd>\n');
    for (const m of xml.matchAll(/<location href="([^"]*)"/g)) fs.writeFileSync(path.join(tree, 'rpm/fedora/45', d, m[1]), '');
  }
  const s = path.join(tree, 'deb/debian/trixie');
  fs.mkdirSync(s, { recursive: true });
  fs.writeFileSync(path.join(s, 'Packages'), served.trixie.join('\n\n') + '\n');
  for (const m of served.trixie.join('\n').matchAll(/^Filename: \.\/(.*)$/gm)) {
    fs.mkdirSync(path.dirname(path.join(s, m[1])), { recursive: true });
    fs.writeFileSync(path.join(s, m[1]), '');
  }
  fs.writeFileSync(path.join(dir, 'keep.yml'), 'keep:\n');
  return { dir, tree };
}

const CELLS = 'fedora/45/x86_64,fedora/45/aarch64,debian/trixie/amd64,debian/trixie/arm64';
function plan(served, extra = []) {
  const { dir, tree } = channel(served);
  const json = path.join(dir, 'plan.json');
  const r = spawnSync(process.execPath, [select, '--keep', path.join(dir, 'keep.yml'), '--tree', tree, '--newest', '2', '--cells', CELLS,
    '--require-files', '--json', json, ...extra], { encoding: 'utf8' });
  return { ...r, dir, json, plan: fs.existsSync(json) ? JSON.parse(fs.readFileSync(json, 'utf8')) : null };
}
const row = (rows, file) => rows.find((r) => r.path === file);

test('the 0.20.3 aarch64 case: newest 2 plus the closure keeps every dependency of the kept plugin-qualify, transitively, and names whose', () => {
  const r = plan(servedBefore());
  assert.equal(r.status, 0, r.stderr);
  const kept = (file, why) => {
    const k = row(r.plan.keep, file);
    assert.ok(k, `${file} is kept`);
    assert.equal(k.reason, why, file);
  };
  const forQualify = 'kept for plugin-qualify-0.20.3-1.fc45 (aarch64)';
  kept('rpm/fedora/45/aarch64/omx-clap-core-0.31.2-1.fc45.aarch64.rpm', forQualify);
  kept('rpm/fedora/45/aarch64/omx-clap-host-0.31.2-1.fc45.aarch64.rpm', forQualify);
  kept('rpm/fedora/45/aarch64/plugin-hostd-0.20.3-1.fc45.aarch64.rpm', forQualify);
  // the closure is transitive: what a closure-kept build requires is kept for it in turn
  kept('rpm/fedora/45/aarch64/libomx-domain-0.1.5-1.fc45.aarch64.rpm', 'kept for omx-clap-core-0.31.2-1.fc45 (aarch64)');
  kept('deb/debian/trixie/arm64/plugin-hostd_0.20.3_arm64.deb', 'kept for plugin-qualify-0.20.3 (arm64)');
  // resolved per cell: x86_64 has no 0.20.3 build and needs none of it; nothing beyond newest 2 is kept there
  assert.deepEqual(r.plan.delete.filter((d) => d.arch === 'x86_64'), []);
  assert.deepEqual(r.plan.uninstallable, []);
  assert.deepEqual(r.plan.alreadyUninstallable, []);
  // the plan text names the closure keeps, as the operator reads the dry run
  assert.match(r.stdout, /keep\s+0\.31\.2-1\.fc45\s+aarch64\s+kept for plugin-qualify-0\.20\.3-1\.fc45 \(aarch64\)/);
});

test('the sabotage: without the closure step the dependencies are deleted and the plan refuses itself', () => {
  const r = plan(servedBefore(), ['--skip-closure']);
  assert.equal(r.status, 1, 'the plan invariant refuses what the closure would have kept');
  assert.ok(row(r.plan.delete, 'rpm/fedora/45/aarch64/omx-clap-core-0.31.2-1.fc45.aarch64.rpm'), 'omx-clap-core 0.31.2 is pruned');
  assert.ok(row(r.plan.delete, 'rpm/fedora/45/aarch64/plugin-hostd-0.20.3-1.fc45.aarch64.rpm'), 'plugin-hostd 0.20.3 is pruned');
  assert.match(r.stderr, /plugin-qualify 0\.20\.3-1\.fc45 \(aarch64\) requires \(?omx-clap-core >= 0\.31\.2 with omx-clap-core < 0\.32/);
  assert.ok(row(r.plan.delete, 'deb/debian/trixie/arm64/plugin-hostd_0.20.3_arm64.deb'), 'the arm64 plugin-hostd 0.20.3 is pruned');
});

test('today\'s tree: a kept build whose dependency its cell serves in no version it accepts is named, never passed as the distribution\'s', () => {
  const r = plan(servedNow());
  // not the plan's doing (nothing it deletes would satisfy it): named, not a refusal (ruled 2026-11-16)
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.plan.alreadyUninstallable, [
    'rpm fedora/45 plugin-qualify 0.20.3-1.fc45 (aarch64): already uninstallable, unchanged: requires omx-clap-host >= 0.31.2 with omx-clap-host < 0.32, which no build of fedora/45 aarch64 satisfies',
  ], 'the cell serves omx-clap-host outside the range; omx-clap-core, plugin-hostd (x86_64 only), libjack amd64 and libc.so.6 are not the cell\'s');
  assert.match(r.stdout, /already did not install before the plan[\s\S]*plugin-qualify 0\.20\.3-1\.fc45 \(aarch64\)/);
});

test('expect.mjs: the check of a plan masks what the plan deletes in its cell, so it runs before anything is pushed', () => {
  const r = plan(servedBefore());
  const run = (format, repo, arch) => spawnSync(process.execPath, [expectMjs, '--plan', r.json, '--format', format, '--repo', repo, '--arch', arch], { encoding: 'utf8' });
  const rpm = run('rpm', 'fedora/45', 'aarch64');
  assert.equal(rpm.status, 0, rpm.stderr);
  const masks = rpm.stdout.split('\n').filter((l) => l.startsWith('mask '));
  assert.deepEqual(masks.sort(), ['mask libomx-domain-0.1.4-1.fc45.aarch64'], 'aarch64 deletes the one build outside newest 2 and the closure');
  assert.ok(rpm.stdout.includes('install omx-clap-core-0.31.2-1.fc45.aarch64'));
  // x86_64 deletes nothing: an empty mask
  assert.deepEqual(run('rpm', 'fedora/45', 'x86_64').stdout.split('\n').filter((l) => l.startsWith('mask ')), []);
  const sab = plan(servedBefore(), ['--skip-closure']);
  const deb = spawnSync(process.execPath, [expectMjs, '--plan', sab.json, '--format', 'deb', '--repo', 'debian/trixie', '--arch', 'arm64'], { encoding: 'utf8' });
  assert.ok(deb.stdout.split('\n').includes('mask plugin-hostd 0.20.3'), deb.stdout);
});

test('expect.mjs: a build the plan deletes from one directory and keeps in another of the cell is not masked', () => {
  // staging, 2026-12-23: the same noarch build lay in x86_64/ and in noarch/, the plan deleted the first copy, and a mask
  // names a build, not a directory: the kept copy was masked too and the check went red on six language packs
  const row = (dir, o = {}) => ({ format: 'rpm', repo: 'fedora/45', dir, name: 'pq-langpack-ca', arch: 'noarch', version: '0.26.1-1.fc45', size: 16623, built: 1797752075, ...o });
  const f = path.join(scratch('expect-twin-'), 'plan.json');
  const masks = (keep, gone) => {
    fs.writeFileSync(f, JSON.stringify({ keep, delete: gone }));
    const r = spawnSync(process.execPath, [expectMjs, '--plan', f, '--format', 'rpm', '--repo', 'fedora/45', '--arch', 'x86_64'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.split('\n').filter((l) => l.startsWith('mask '));
  };
  const mask = ['mask pq-langpack-ca-0.26.1-1.fc45.noarch'];
  assert.deepEqual(masks([row('noarch')], [row('x86_64')]), []);
  // no copy kept, or the kept copy is another build under the same version: masked, so the check says it
  assert.deepEqual(masks([], [row('x86_64')]), mask);
  assert.deepEqual(masks([row('noarch', { version: '0.26.2-1.fc45' })], [row('x86_64')]), mask);
  assert.deepEqual(masks([row('noarch', { built: 1797752999 })], [row('x86_64')]), mask);
  assert.deepEqual(masks([row('noarch', { size: 16624 })], [row('x86_64')]), mask);
  assert.deepEqual(masks([row('noarch', { repo: 'fedora/44' })], [row('x86_64')]), mask);
});
