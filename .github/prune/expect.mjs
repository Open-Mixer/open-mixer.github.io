#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
//
// What the check after a prune asks the package manager, from the plan select.mjs wrote:
//
//   expect.mjs --plan plan.json --format rpm --repo fedora/44 --arch x86_64
//   expect.mjs --plan plan.json --format deb --repo debian/bookworm --arch amd64
//
// prints one line per kept package the architecture installs ("install <spec>[,<spec>...]", as dnf or apt
// takes them), one per package name with the version that must resolve as the newest ("newest <name> <version>"),
// and one per build the plan takes out of the cell ("mask <name>-<version>-<release>.<arch>" for rpm, a dnf exclude;
// "mask <name> <version>" for deb, an apt pin at -1). The masks make the channel as it is served look like the
// planned one, so the check runs on the plan before anything is pushed, and the apply needs it green. Measured on the
// served channel, 2026-12-04: fc45 x86_64 omx-clap-host resolves 0.38.1-1.fc45 unmasked and 0.37.0-1.fc45 with
// --exclude=omx-clap-host-0.38.1-1.fc45.x86_64, and installing the excluded build fails (exit 1); trixie's candidate
// moves from 0.38.1 to 0.37.0 under the -1 pin. An apt pin does not stop an explicit name=version install (exit 0),
// which is why only kept builds (and their kept `needs`) ever appear on an install line.
import fs from 'node:fs';
import { rpmEvrCmp, debVersionCmp } from './prune.mjs';

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); if (i < 0) throw new Error(`${k} is required`); return args[i + 1]; };
const plan = JSON.parse(fs.readFileSync(opt('--plan'), 'utf8'));
// a plan without its deletions would mask nothing and check the channel as served, not the plan: refused
if (!Array.isArray(plan.keep) || !Array.isArray(plan.delete)) throw new Error(`${opt('--plan')}: not a plan (no keep and delete lists)`);
const format = opt('--format'), repo = opt('--repo'), arch = opt('--arch');
const indep = format === 'rpm' ? 'noarch' : 'all';

const rows = plan.keep.filter((k) => k.format === format && k.repo === repo && (k.arch === arch || k.arch === indep));
const evr = (v) => { const m = v.match(/^(?:(\d+):)?(.*)-([^-]*)$/); return { epoch: m[1] || '0', ver: m[2], rel: m[3] }; };
const cmp = format === 'rpm' ? (a, b) => rpmEvrCmp(evr(a), evr(b)) : debVersionCmp;

// dnf steps a dependency back to the version an exact Requires names; apt does not, so a deb is installed
// together with the kept packages of its source at the same version (omx-plugins=0.5.1 with its -clap and
// -lv2 0.5.1), comma separated
const spec = (r) => (format === 'rpm' ? `${r.name}-${r.version.replace(/^\d+:/, '')}.${r.arch}` : `${r.name}=${r.version}`);
// a deb row also names `needs` (the plan's note of the older dependency builds apt must be told about, see
// prune.mjs): they join the install, and their own companions and needs with them
const byNameVersion = new Map();
for (const r of rows) byNameVersion.set(`${r.name}=${r.version}`, [...(byNameVersion.get(`${r.name}=${r.version}`) || []), r]);
const bundle = (r) => {
  const seen = new Set([r]);
  for (const x of seen) {
    if (format !== 'deb') break;
    for (const o of rows) if (o.source === x.source && o.version === x.version) seen.add(o);
    for (const n of x.needs || []) for (const o of byNameVersion.get(n) || []) seen.add(o);
  }
  return [r, ...[...seen].filter((o) => o !== r)];
};
const newest = new Map();
for (const r of rows) {
  console.log(`install ${bundle(r).map(spec).join(',')}`);
  if (!newest.has(r.name) || cmp(r.version, newest.get(r.name)) > 0) newest.set(r.name, r.version);
}
for (const [name, version] of [...newest].sort()) console.log(`newest ${name} ${version}`);
// a mask names a build, not a file: the same build deleted from one directory and kept in another of the cell stays in
// the channel, so it is not masked (staging fc45, 2026-12-23: a noarch build in x86_64/ and in noarch/)
const same = (a, b) => ['name', 'version', 'arch', 'size', 'built'].every((k) => a[k] === b[k]);
const gone = plan.delete.filter((k) => k.format === format && k.repo === repo && (k.arch === arch || k.arch === indep) && !rows.some((r) => same(r, k)));
for (const r of gone) console.log(format === 'rpm' ? `mask ${r.name}-${r.version.replace(/^\d+:/, '')}.${r.arch}` : `mask ${r.name} ${r.version}`);
