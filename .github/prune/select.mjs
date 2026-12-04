#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
//
// Print what the prune keeps and deletes in the package repository, and write the plan as JSON.
//
//   select.mjs --keep keep.yml [--pins pins.json] --tree <channel checkout> [--json plan.json] [--expect-clean]
//   --keeplist channel/keep-list.txt   the generated pins of Open-Mixer/.github; --newest N keeps the N newest builds of
//                                      every package per architecture (default 1); a keep-list line the channel does not serve
//                                      is printed as a note (it protects nothing) and is not a failure
//   select.mjs --keep keep.yml --tree <channel checkout> --check plan.json
//   select.mjs --keep keep.yml [--pins pins.json] --url https://www.openmixer.org [--rpm fedora/44/x86_64,...] [--deb bookworm,...]
//
// --pins adds the entries pins.mjs derived from openmixer's branches to keep.yml's. A plan that would still
// delete every build of a pinned version that exists exits 1, after printing and writing it.
// --drop name@version[:cell],...  drop mode: delete every build of those source versions (all subpackages, architectures, the
//                           source) and nothing else; --newest and the orphan sweep do not apply.
//                           A cell (trixie/arm64, bookworm/all, fedora/44/x86_64) limits an entry to that
//                           suite or release and architecture: only those builds go, the source stays.
//                           package=<binary>@<version>:<cell> is a binary entry: it deletes that one binary's
//                           build in that cell (its .deb, or its .rpm in an rpm cell, and so its index stanza)
//                           and nothing else: not the source's other binaries, not the source. The cell is
//                           required. A deb suite is one flat index (one Packages for every architecture), so an
//                           Architecture: all binary has one listing: its cell is <suite>/all, which removes it for
//                           every architecture; a binary entry naming an architecture for an all binary is refused
//                           (exit 1, 'flat index: one listing for every architecture'). Binary and source entries mix
//                           in one list; the plan prints a binary entry's deletions as such, and the invariant below
//                           judges what remains, over every architecture.
// A drop overrides a pin on the versions it names (they are printed under 'dropped although pinned').
// --only rpm|deb reads that half alone.
// --cells fedora/44/x86_64,debian/trixie/amd64,... the cells the release matrix publishes (check-matrix, read by the
// workflow). The invariant judges the binaries of those cells, and the noarch and all packages against those
// architectures alone; a binary of an architecture outside the set (aarch64 rpm while the rpi5 builder is not up)
// is kept and planned as before, but a skew that exists only there is not judged. Without --cells every
// architecture of the tree is judged.
// --skip-closure plans without the dependency closure, to see the plan invariant fail (a test uses it).
// --check plan.json judges a plan already written: every kept package of it must still install from the kept
// ones (exit 1 and the failures if not), and nothing is selected.
// --tree reads every rpm/fedora/<release>/<dir>/repodata and deb/debian/<suite>/Packages of a checkout, and
// also deletes package files that no index lists. --url reads the served indexes of the named directories.
// --expect-clean exits 1 when anything would be deleted: the check that a pruned tree is what the plan said.
// --batch N deletes only the builds of the N packages (package names, as dnf and apt list them) whose
// deletions hold the oldest build time, and keeps every other deletion for a later run ('not in this run's batch');
// the plan's "batch" names them. --batch-from plan.json restricts to that plan's batch (the apply re-plans with it,
// and --expect-clean with it checks the batch is gone). A scheduled prune runs with a small batch (#35).
// Paths in the plan are relative to the tree (rpm/..., deb/...): the channel root, or staging/ for --tree staging.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { parseKeepList, keepEntries, missing, pendingPins } from './keeplist.mjs';
import { parseKeep, parsePrimary, parsePackages, selectRepo, parseDrop, unusedPins, pinsLost, uninstallable, judgeUninstallable, report, batchKey, pickBatch, newestDeleted } from './prune.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const flag = (k) => args.includes(k);

function decompress(buf, name) {
  if (name.endsWith('.zst')) {
    return zlib.zstdDecompressSync ? zlib.zstdDecompressSync(buf) : execFileSync('zstd', ['-dc'], { input: buf, maxBuffer: 1 << 30 });
  }
  if (name.endsWith('.gz')) return zlib.gunzipSync(buf);
  if (name.endsWith('.xz')) return execFileSync('xz', ['-dc'], { input: buf, maxBuffer: 1 << 30 });
  return buf;
}

async function get(url) {
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(url);
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (attempt >= 5 || r.status < 500) throw new Error(`${url}: HTTP ${r.status}`);
    await new Promise((res) => setTimeout(res, 2000 * attempt));
  }
}

const primaryHref = (repomd) => {
  const m = repomd.match(/<data type="primary">[\s\S]*?<location href="([^"]*)"/);
  if (!m) throw new Error('repomd.xml names no primary');
  return m[1];
};

async function main() {
  const keep = parseKeep(fs.readFileSync(opt('--keep', 'keep.yml'), 'utf8'));
  if (opt('--pins')) keep.push(...JSON.parse(fs.readFileSync(opt('--pins'), 'utf8')));
  const keepLines = opt('--keeplist') ? parseKeepList(fs.readFileSync(opt('--keeplist'), 'utf8')) : [];
  keep.push(...keepEntries(keepLines));
  const newest = Number(opt('--newest', '1'));
  if (!Number.isInteger(newest) || newest < 1) throw new Error('--newest takes a whole number of at least 1');
  const drops = parseDrop(opt('--drop', ''));
  const tree = opt('--tree');
  const url = opt('--url');
  if (!tree === !url) throw new Error('give exactly one of --tree and --url');
  if (args.includes('--require-files') && !tree) {
    console.error('--require-files needs --tree: the files are checked on disk, and --url reads no disk; refusing rather than skipping the check');
    process.exit(1);
  }
  const rpmRepos = new Map(); // fedora/44 -> pkgs
  const debRepos = new Map();
  const listed = new Set();
  const add = (m, k, pkgs) => (m.get(k) || m.set(k, []).get(k)).push(...pkgs);
  const only = opt('--only');
  if (only && only !== 'rpm' && only !== 'deb') throw new Error('--only takes rpm or deb');
  const want = (f) => !only || only === f;

  if (tree) {
    const rpmRoot = path.join(tree, 'rpm/fedora');
    for (const rel of want('rpm') && fs.existsSync(rpmRoot) ? fs.readdirSync(rpmRoot).sort() : []) {
      for (const dir of fs.readdirSync(path.join(rpmRoot, rel)).sort()) {
        const repodata = path.join(rpmRoot, rel, dir, 'repodata');
        if (!fs.existsSync(path.join(repodata, 'repomd.xml'))) continue;
        const href = primaryHref(fs.readFileSync(path.join(repodata, 'repomd.xml'), 'utf8'));
        const xml = decompress(fs.readFileSync(path.join(rpmRoot, rel, dir, href)), href).toString('utf8');
        add(rpmRepos, `fedora/${rel}`, parsePrimary(xml, `fedora/${rel}`, dir));
      }
    }
    const debRoot = path.join(tree, 'deb/debian');
    for (const suite of want('deb') && fs.existsSync(debRoot) ? fs.readdirSync(debRoot).sort() : []) {
      const p = path.join(debRoot, suite, 'Packages');
      if (fs.existsSync(p)) add(debRepos, `debian/${suite}`, parsePackages(fs.readFileSync(p, 'utf8'), `debian/${suite}`));
    }
  } else {
    const base = url.replace(/\/$/, '');
    for (const d of want('rpm') ? opt('--rpm', 'fedora/44/x86_64,fedora/44/noarch,fedora/44/aarch64,fedora/44/SRPMS').split(',') : []) {
      const [distro, rel, dir] = d.split('/');
      const href = primaryHref((await get(`${base}/rpm/${d}/repodata/repomd.xml`)).toString('utf8'));
      const xml = decompress(await get(`${base}/rpm/${d}/${href}`), href).toString('utf8');
      add(rpmRepos, `${distro}/${rel}`, parsePrimary(xml, `${distro}/${rel}`, dir));
    }
    for (const suite of want('deb') ? opt('--deb', 'bookworm,trixie').split(',') : []) {
      add(debRepos, `debian/${suite}`, parsePackages((await get(`${base}/deb/debian/${suite}/Packages`)).toString('utf8'), `debian/${suite}`));
    }
  }

  // --require-files: every file an index lists is on disk where its own location says (the repodata href under
  // the repository directory; a deb's Filename under its suite). A listed file that is missing is a channel
  // inconsistency: it is named, and the run refuses before the plan, so nothing is ever half pruned.
  if (args.includes('--require-files')) {
    const absent = [];
    for (const [format, repos] of [['rpm', rpmRepos], ['deb', debRepos]]) {
      for (const [repo, pkgs] of repos) {
        for (const p of pkgs) if (!fs.existsSync(path.join(tree, format, repo, p.file))) absent.push(`${format}/${repo}/${p.file}`);
      }
    }
    if (absent.length) {
      console.error(`the index lists ${absent.length} file(s) that are not on disk where it says: a channel inconsistency, refusing before any delete:\n${absent.sort().join('\n')}`);
      process.exit(1);
    }
  }

  if (opt('--check')) {
    const kept = new Set(JSON.parse(fs.readFileSync(opt('--check'), 'utf8')).keep.map((r) => r.path));
    const bad = [];
    for (const [format, repos] of [['rpm', rpmRepos], ['deb', debRepos]]) {
      for (const [repo, pkgs] of repos) bad.push(...uninstallable(pkgs, new Set(pkgs.filter((p) => kept.has(`${format}/${repo}/${p.file}`)).map((p) => p.file))));
    }
    console.log(bad.length ? bad.join('\n') : 'every kept package installs from the kept ones');
    process.exit(bad.length ? 1 : 0);
  }

  // the cells the release matrix publishes, judged alone (--cells); every architecture when none is named
  const cellList = opt('--cells');
  if (cellList !== undefined && !cellList.split(',').some(Boolean)) {
    console.error('--cells is empty: the release matrix published no cells; refusing to judge nothing');
    process.exit(1);
  }
  const cellSet = cellList === undefined ? null : new Set(cellList.split(',').filter(Boolean));
  const judgedIn = (p) => !cellSet || p.arch === 'src' || p.arch === 'noarch' || p.arch === 'all' || cellSet.has(`${p.repo}/${p.arch}`);

  const selected = [];
  const all = [];
  for (const [format, repos] of [['rpm', rpmRepos], ['deb', debRepos]]) {
    for (const [repo, pkgs] of repos) {
      all.push(...pkgs);
      const r = selectRepo(pkgs, keep, { newest, closure: !flag('--skip-closure'), drop: drops });
      for (const row of [...r.keep, ...r.delete]) { row.path = `${format}/${repo}/${row.file}`; listed.add(row.path); }
      selected.push({ r, pkgs });
    }
  }

  // the batch (#35): --batch N deletes the builds of at most N packages, the ones whose deletions are oldest; every
  // other deletion stays for a later run. Everything outside the batch is kept before the closure, so a build of the
  // batch that a staying package needs stays too; a package held so (nothing of it can go this run) does not count,
  // and the next oldest joins, until N packages delete something or none is left. --batch-from plan.json is that
  // plan's batch again (the apply's re-plans and clean checks).
  const why = (n) => `not in this run's batch of ${n}`;
  const rerun = (names, n) => selected.map(({ r, pkgs }) => {
    const b = selectRepo(pkgs, keep, { newest, closure: !flag('--skip-closure'), batch: { names: new Set(names), why: why(n) } });
    for (const row of [...b.keep, ...b.delete]) row.path = `${row.format}/${row.repo}/${row.file}`;
    return { r: b, pkgs };
  });
  const deleting = (sel) => new Set(sel.flatMap(({ r }) => r.delete).map(batchKey));
  let batch = null;
  let chosen = selected;
  if (opt('--batch') !== undefined && opt('--batch-from') !== undefined) throw new Error('give at most one of --batch and --batch-from');
  if (opt('--batch') !== undefined && opt('--batch') !== '') {
    const n = Number(opt('--batch'));
    if (!Number.isInteger(n) || n < 1) throw new Error('--batch takes a whole number of packages, at least 1');
    if (drops.length) throw new Error('--batch prunes the oldest packages, --drop names its own: give one of them');
    const deletions = selected.flatMap(({ r }) => r.delete);
    const order = pickBatch(deletions, Infinity, selected.flatMap(({ r }) => [...r.keep, ...r.delete]));
    let names = order.slice(0, n);
    chosen = rerun(names, n);
    for (let rest = order.slice(n); deleting(chosen).size < n && rest.length;) {
      names = [...names, ...rest.slice(0, n - deleting(chosen).size)];
      rest = order.filter((k) => !names.includes(k));
      chosen = rerun(names, n);
    }
    const going = deleting(chosen);
    batch = { size: n, over: order.length, names, held: names.filter((k) => !going.has(k)) };
  } else if (opt('--batch-from')) {
    const from = JSON.parse(fs.readFileSync(opt('--batch-from'), 'utf8')).batch;
    if (from) {
      chosen = rerun(from.names, from.size);
      batch = { ...from, over: deleting(selected).size };
    }
  }
  // the names the channel serves, per format, over every release and architecture: a requirement on one of them is
  // ours to meet in the requiring build's cell, never the distribution's (prune.mjs unmetInCell)
  const owned = { rpm: new Set(), deb: new Set() };
  for (const p of all) if (p.arch !== 'src') for (const pr of p.provides) owned[p.format].add(pr.name);
  const results = [];
  for (const { r, pkgs } of chosen) {
    // only what the plan NEWLY breaks fails it; a dependent that already did not install is named, unchanged
    const judged = judgeUninstallable(pkgs.filter(judgedIn), new Set(r.keep.map((x) => x.file)), { owned: owned[pkgs[0]?.format] });
    r.uninstallable = judged.refused;
    r.alreadyUninstallable = judged.already;
    // the newest builds are never deleted outside drop mode, whatever the selection decided (#35)
    const exempt = new Set(r.notes.map((n) => n.match(/^(\S+): (\S+) is dropped, its exact dependency/)).filter(Boolean).map((m) => `${m[1]} ${m[2]}`));
    r.newestDeleted = drops.length ? [] : newestDeleted(pkgs, new Set(r.delete.map((x) => x.file)), newest, exempt);
    results.push(r);
  }

  // files of the per-release trees that no index lists: unreachable, and gone with the rest. Files beside the
  // trees (rpm/openmixer-release.noarch.rpm, deb/openmixer-release.deb) are installed by their fixed URL, not
  // through an index, and are never orphans.
  const orphans = [];
  if (tree && !drops.length) {
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(d, e.name);
      if (e.isDirectory()) return e.name === 'repodata' ? [] : walk(p);
      return /\.(rpm|deb)$/.test(e.name) ? [path.relative(tree, p)] : [];
    });
    for (const [fmt, top] of [['rpm', 'rpm/fedora'], ['deb', 'deb/debian']]) if (want(fmt) && fs.existsSync(path.join(tree, top))) {
      for (const f of walk(path.join(tree, top))) if (!listed.has(f)) orphans.push(f);
    }
  }

  const plan = {
    batch: batch && { size: batch.size, names: batch.names, held: batch.held || [] },
    keep: results.flatMap((r) => r.keep),
    delete: results.flatMap((r) => r.delete),
    orphans: orphans.sort(),
    notes: results.flatMap((r) => r.notes),
    warnings: only ? [] : unusedPins(keep, all),
    missingPins: only ? [] : missing(keepLines, all),
    pendingPins: only ? [] : pendingPins(keepLines, all),
    refused: results.flatMap((r) => r.refused || []),
    uninstallable: results.flatMap((r) => r.uninstallable),
    alreadyUninstallable: results.flatMap((r) => r.alreadyUninstallable),
    newestDeleted: results.flatMap((r) => r.newestDeleted),
    lost: pinsLost(keep, all, new Set(results.flatMap((r) => r.keep).map((r) => r.path))),
  };
  console.log(report(results));
  if (plan.orphans.length) console.log(`\nfiles no index lists (deleted):\n${plan.orphans.map((f) => '  ' + f).join('\n')}`);
  if (plan.notes.length) console.log(`\nnotes:\n${plan.notes.map((n) => '  ' + n).join('\n')}`);
  if (plan.alreadyUninstallable.length) console.log(`\nkept packages that already did not install before the plan (not its doing, not a refusal):\n${plan.alreadyUninstallable.map((n) => '  ' + n).join('\n')}`);
  if (plan.pendingPins.length) console.log(`\nkeep-list floors pending (the channel serves no such package yet; not a refusal, resolved when it is served):\n${plan.pendingPins.map((n) => '  ' + n).join('\n')}`);
  // a pin the channel does not serve protects nothing (the prune deletes only what is served): named, never a refusal
  // (2026-11-27: five zynthian-sys omx-track pins on trixie/arm64 stopped every plan for a week, open-mixer.github.io#35)
  if (plan.missingPins.length) console.log(`\nkeep-list lines the channel does not serve (a note: nothing of theirs to keep):\n${plan.missingPins.map((n) => '  ' + n).join('\n')}`);
  if (plan.warnings.length) console.log(`\nkeep.yml pins that match nothing:\n${plan.warnings.map((n) => '  ' + n).join('\n')}`);
  const count = (rows, f) => rows.filter((r) => r.format === f).length;
  if (batch) {
    const held = new Set(batch.held || []);
    console.log(`\nbatch: ${batch.names.length - held.size} of the ${batch.over} package(s) with something to delete, oldest first (batch of ${batch.size}; a held package's dependents join it): ${batch.names.filter((k) => !held.has(k)).join(' ') || 'none'}`);
    if (held.size) console.log(`  held this run (a package outside the batch needs what they would delete): ${[...held].join(' ')}`);
  }
  console.log('\nsummary:');
  const mib = (rows, f) => (rows.filter((r) => r.format === f).reduce((n, r) => n + (r.size || 0), 0) / 1048576).toFixed(1);
  for (const f of ['rpm', 'deb'].filter(want)) {
    console.log(`  ${f}: keep ${count(plan.keep, f)} (${mib(plan.keep, f)} MiB), delete ${count(plan.delete, f)} (${mib(plan.delete, f)} MiB)`);
  }
  if (tree) console.log(`  files no index lists: ${plan.orphans.length}`);
  if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(plan, null, 2) + '\n');
  if (plan.newestDeleted.length) {
    console.error(`the plan deletes one of the newest ${newest} builds of a package, refused:\n${plan.newestDeleted.map((n) => '  ' + n).join('\n')}`);
    process.exit(1);
  }
  if (plan.refused.length) {
    console.error(`the drop names a cell its index cannot remove alone:\n${plan.refused.map((n) => '  ' + n).join('\n')}`);
    process.exit(1);
  }
  if (plan.lost.length && drops.length) {
    // the drop names its versions on purpose: a pin on one is overridden and reported, not a failure
    console.log(`\ndropped although pinned (named by the drop):\n${plan.lost.map((n) => '  ' + n).join('\n')}`);
  } else if (plan.lost.length) {
    console.error(`the plan deletes every build of a pinned version:\n${plan.lost.map((n) => '  ' + n).join('\n')}`);
    process.exit(1);
  }
  if (plan.uninstallable.length) {
    console.error(`the plan leaves a kept package uninstallable:\n${plan.uninstallable.map((n) => '  ' + n).join('\n')}`);
    process.exit(1);
  }
  if (flag('--delete-list')) for (const r of plan.delete) console.log(`delete\t${r.size}\t${r.path}`);
  if (flag('--expect-clean') && (plan.delete.length || plan.orphans.length)) {
    console.error(`not clean: ${plan.delete.length} indexed and ${plan.orphans.length} unindexed package(s) would still be deleted`);
    process.exit(1);
  }
}

main().catch((e) => { console.error(e.message); process.exit(2); });
