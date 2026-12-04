#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
//
// What the site would weigh after the channels are cut to the owner's rules (2026-12-04), and what goes: a dry run.
//
//   site-size-plan.mjs --listing <file> [--plan <prefix>=<plan.json> ...] [--mirror <cluster repository URL>]
//                      [--limit-mib 900] [--delete-list <file>]
//
// The rules:
//   - devel/<wave> packages live only on the cluster repository until they reach staging: EVERY devel/*
//     tree comes off the site. With --mirror each of its files is asked for there (HEAD) and must answer 200 with the
//     same Content-Length; a file the mirror lacks is listed as MISSING ON MIRROR and fails the run (nothing of that
//     wave should go before the mirror holds it).
//   - staging and production keep the newest 2 versions of each package: the deletions are the prune's own plan
//     (select.mjs --newest 2, keep.yml, the pins and the keep-list, the installability closure), one plan per tree,
//     given as --plan staging/=plan-staging.json --plan =plan-root.json (the prefix is the tree's path in the site).
// --listing is "<bytes> <path>" per file of the site's main, e.g.
//   gh api 'repos/Open-Mixer/open-mixer.github.io/git/trees/main?recursive=1' \
//     --jq '.tree[] | select(.type == "blob") | "\(.size) \(.path)"'
// It prints the MiB per top-level area before and after, every path it would delete with its bytes, and the totals.
// Exit 1 when the site after the cut is still above --limit-mib, or a devel file is missing on the mirror.
// --delete-list writes the devel paths alone (the package trees go through the prune workflow, which regenerates and
// signs their metadata).
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const opt = { plans: [], limit: 900 };
for (let i = 0; i < args.length; i++) {
  const a = args[i], v = () => { if (i + 1 >= args.length) die(`${a} needs a value`); return args[++i]; };
  if (a === '--listing') opt.listing = v();
  else if (a === '--plan') { const [prefix, file] = v().split(/=(.*)/s); opt.plans.push({ prefix, file }); }
  else if (a === '--mirror') opt.mirror = v().replace(/\/$/, '');
  else if (a === '--limit-mib') opt.limit = Number(v());
  else if (a === '--delete-list') opt.deleteList = v();
  else die(`unknown argument ${a}`);
}
function die(m) { console.error(`site-size-plan: ${m}`); process.exit(2); }
if (!opt.listing) die('--listing is required');
if (!(opt.limit > 0)) die('--limit-mib is a positive number');

const MiB = 1024 * 1024;
const files = new Map();
for (const line of readFileSync(opt.listing, 'utf8').split('\n')) {
  const m = line.match(/^(\d+) (.+)$/);
  if (m) files.set(m[2], Number(m[1]));
}
if (files.size === 0) die(`${opt.listing} lists no file`);

// the area a path is counted under: devel/<wave>, staging/<rpm|deb>, the root's rpm and deb, or its first directory
const area = (p) => { const s = p.split('/'); return ['devel', 'staging'].includes(s[0]) && s.length > 2 ? `${s[0]}/${s[1]}` : s[0]; };

const del = new Map(); // path -> why
for (const p of files.keys()) if (p.startsWith('devel/')) del.set(p, 'devel: lives on the cluster repository only');
const notes = [];
for (const { prefix, file } of opt.plans) {
  const plan = JSON.parse(readFileSync(file, 'utf8'));
  for (const r of [...plan.delete.map((d) => d.path), ...plan.orphans]) {
    const p = prefix + r;
    if (!files.has(p)) { notes.push(`${p}: in the plan, not in the listing (the listing is older or newer than the plan)`); continue; }
    del.set(p, `${prefix || 'root '}keep newest 2`);
  }
  for (const n of plan.missingPins ?? []) notes.push(`${prefix || 'root '}: ${n}`);
  if ((plan.refused ?? []).length || (plan.uninstallable ?? []).length) die(`${file}: the plan is refused (${JSON.stringify(plan.refused ?? plan.uninstallable)})`);
}

const missing = [];
if (opt.mirror) {
  const devel = [...files.keys()].filter((p) => p.startsWith('devel/'));
  for (let i = 0; i < devel.length; i += 16) {
    await Promise.all(devel.slice(i, i + 16).map(async (p) => {
      let why = null;
      try {
        const r = await fetch(`${opt.mirror}/${p.split('/').map(encodeURIComponent).join('/')}`, { method: 'HEAD' });
        if (r.status !== 200) why = `HTTP ${r.status}`;
        else if (Number(r.headers.get('content-length')) !== files.get(p) && !/(^|\/)(repomd\.xml|InRelease|Release|Packages)/.test(p))
          why = `${r.headers.get('content-length')} bytes there, ${files.get(p)} here`;
      } catch (e) { why = e.message; }
      if (why) missing.push(`${p} (${why})`);
    }));
  }
}

const before = new Map(), after = new Map();
for (const [p, b] of files) {
  const a = area(p);
  before.set(a, (before.get(a) ?? 0) + b);
  if (!del.has(p)) after.set(a, (after.get(a) ?? 0) + b);
}
const sum = (m) => [...m.values()].reduce((x, y) => x + y, 0);
const mib = (b) => (b / MiB).toFixed(1).padStart(8);

console.log('# area  MiB before  MiB after');
for (const a of [...before.keys()].sort((x, y) => before.get(y) - before.get(x)))
  console.log(`${mib(before.get(a))} ${mib(after.get(a) ?? 0)}  ${a}`);
console.log('');
console.log('# would delete: <bytes> <path>  <why>');
for (const [p, why] of [...del].sort()) console.log(`DELETE ${files.get(p)} ${p}  ${why}`);
console.log('');
for (const n of notes) console.log(`NOTE ${n}`);
for (const m of missing) console.log(`MISSING ON MIRROR ${m}`);
const deleted = sum(before) - sum(after);
console.log(`site: ${(sum(before) / MiB).toFixed(1)} MiB before, ${(sum(after) / MiB).toFixed(1)} MiB after, ` +
  `${del.size} file(s) and ${(deleted / MiB).toFixed(1)} MiB deleted; limit ${opt.limit} MiB` +
  (opt.mirror ? `; devel files checked on ${opt.mirror}: ${missing.length} missing` : '; devel files NOT checked on a mirror'));
if (opt.deleteList) writeFileSync(opt.deleteList, [...del.keys()].filter((p) => p.startsWith('devel/')).sort().join('\n') + '\n');
let fail = false;
if (sum(after) > opt.limit * MiB) { console.error(`site-size-plan: ${(sum(after) / MiB).toFixed(1)} MiB after the cut is above the ${opt.limit} MiB limit`); fail = true; }
if (missing.length) { console.error(`site-size-plan: ${missing.length} devel file(s) the mirror does not hold: keep those waves`); fail = true; }
process.exit(fail ? 1 : 0);
