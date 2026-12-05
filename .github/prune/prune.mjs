// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
//
// What the prune keeps and what it deletes, decided from the indexes alone: the dnf primary.xml of every
// rpm/fedora/<release>/<dir>/ and the apt Packages file of every deb/debian/<suite>/. No I/O here; the CLI
// (select.mjs) and the tests feed it text.
//
// The rule, per repository (one Fedora release, one Debian suite) and per binary package name:
//   - the newest version is kept, and of that version only the newest build (an older Release or Debian
//     revision of the same version is a duplicate build and goes);
//   - a pinned version is kept the same way: one keep.yml names for that name and format, or one that
//     openmixer's main or integration branches pin for its source package (pins.mjs derives those);
//   - a version is kept per architecture: x86_64 and aarch64 (amd64 and arm64) each get the best build of
//     the version that the architecture can install, its own or noarch/all. An architecture that has no
//     build of the newest version keeps its own newest build, and the plan says so;
//   - whatever a kept package requires and only an otherwise deleted package provides is kept too, so
//     every kept package still installs;
//   - a source RPM is kept when a kept binary names it as its source, or when it is the newest of its name.
// Everything else goes.

// ---------------------------------------------------------------- version comparison

// rpmvercmp, as rpm implements it: alternating runs of digits and letters, separators ignored, ~ sorts
// before anything (even the end), ^ after the end but before anything else.
export function rpmvercmp(a, b) {
  if (a === b) return 0;
  let i = 0, j = 0;
  const isAlnum = (c) => /[A-Za-z0-9]/.test(c);
  for (;;) {
    while (i < a.length && !isAlnum(a[i]) && a[i] !== '~' && a[i] !== '^') i++;
    while (j < b.length && !isAlnum(b[j]) && b[j] !== '~' && b[j] !== '^') j++;
    const ca = a[i], cb = b[j];
    if (ca === '~' || cb === '~') {
      if (ca !== '~') return 1;
      if (cb !== '~') return -1;
      i++; j++; continue;
    }
    if (ca === '^' || cb === '^') {
      if (i >= a.length) return -1;
      if (j >= b.length) return 1;
      if (ca !== '^') return 1;
      if (cb !== '^') return -1;
      i++; j++; continue;
    }
    if (i >= a.length || j >= b.length) break;
    const digits = /[0-9]/.test(a[i]);
    const re = digits ? /[0-9]/ : /[A-Za-z]/;
    let ei = i; while (ei < a.length && re.test(a[ei])) ei++;
    let ej = j; while (ej < b.length && re.test(b[ej])) ej++;
    let sa = a.slice(i, ei), sb = b.slice(j, ej);
    if (sb.length === 0) return digits ? 1 : -1; // a number is newer than letters
    if (digits) {
      sa = sa.replace(/^0+/, ''); sb = sb.replace(/^0+/, '');
      if (sa.length !== sb.length) return sa.length > sb.length ? 1 : -1;
    }
    if (sa !== sb) return sa > sb ? 1 : -1;
    i = ei; j = ej;
  }
  if (i >= a.length && j >= b.length) return 0;
  return i >= a.length ? -1 : 1;
}

const num = (s) => (s === undefined || s === null || s === '' ? 0 : Number(s));

// epoch, version, then release; a side without a release (a dependency "= 2.6.0") ignores it
export function rpmEvrCmp(x, y) {
  const e = num(x.epoch) - num(y.epoch);
  if (e) return e > 0 ? 1 : -1;
  const v = rpmvercmp(x.ver, y.ver);
  if (v || !x.rel || !y.rel) return v;
  return rpmvercmp(x.rel, y.rel);
}

// dpkg's verrevcmp: ~ before everything, then the end, then letters, then everything else
function dpkgOrder(c) {
  if (c === undefined) return 0;
  if (c === '~') return -1;
  if (/[0-9]/.test(c)) return 0;
  if (/[A-Za-z]/.test(c)) return c.charCodeAt(0);
  return c.charCodeAt(0) + 256;
}
function verrevcmp(a, b) {
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    let first = 0;
    while ((i < a.length && !/[0-9]/.test(a[i])) || (j < b.length && !/[0-9]/.test(b[j]))) {
      const ac = dpkgOrder(a[i]), bc = dpkgOrder(b[j]);
      if (ac !== bc) return ac > bc ? 1 : -1;
      i++; j++;
    }
    while (a[i] === '0') i++;
    while (b[j] === '0') j++;
    while (i < a.length && /[0-9]/.test(a[i]) && j < b.length && /[0-9]/.test(b[j])) {
      if (!first) first = a.charCodeAt(i) - b.charCodeAt(j);
      i++; j++;
    }
    if (i < a.length && /[0-9]/.test(a[i])) return 1;
    if (j < b.length && /[0-9]/.test(b[j])) return -1;
    if (first) return first > 0 ? 1 : -1;
  }
  return 0;
}

export function parseDebVersion(v) {
  let epoch = 0, rest = v;
  const colon = v.indexOf(':');
  if (colon >= 0) { epoch = Number(v.slice(0, colon)); rest = v.slice(colon + 1); }
  const dash = rest.lastIndexOf('-');
  return dash >= 0
    ? { epoch, upstream: rest.slice(0, dash), revision: rest.slice(dash + 1) }
    : { epoch, upstream: rest, revision: '' };
}

export function debVersionCmp(a, b) {
  const x = parseDebVersion(a), y = parseDebVersion(b);
  if (x.epoch !== y.epoch) return x.epoch > y.epoch ? 1 : -1;
  const u = verrevcmp(x.upstream, y.upstream);
  if (u) return u > 0 ? 1 : -1;
  const r = verrevcmp(x.revision, y.revision);
  return r ? (r > 0 ? 1 : -1) : 0;
}

// semver 2.0 precedence, for npm
export function semverCmp(a, b) {
  const split = (v) => {
    const [core, pre] = v.split('+')[0].split(/-(.*)/s);
    return { core: core.split('.').map(Number), pre: pre ? pre.split('.') : [] };
  };
  const x = split(a), y = split(b);
  for (let k = 0; k < 3; k++) if (x.core[k] !== y.core[k]) return x.core[k] > y.core[k] ? 1 : -1;
  if (!x.pre.length || !y.pre.length) return x.pre.length === y.pre.length ? 0 : (x.pre.length ? -1 : 1);
  for (let k = 0; k < Math.max(x.pre.length, y.pre.length); k++) {
    const p = x.pre[k], q = y.pre[k];
    if (p === undefined) return -1;
    if (q === undefined) return 1;
    const pn = /^\d+$/.test(p), qn = /^\d+$/.test(q);
    if (pn && qn) { if (Number(p) !== Number(q)) return Number(p) > Number(q) ? 1 : -1; }
    else if (pn !== qn) return pn ? -1 : 1;
    else if (p !== q) return p > q ? 1 : -1;
  }
  return 0;
}

// ---------------------------------------------------------------- keep.yml

// keep.yml is a fixed shape, read by this small reader so the prune needs nothing installed:
//   keep:
//     - version: 2.6.0
//       rpm: [name, glob*]        any of rpm, deb, npm, source; at least one
//       deb: [name]
//       npm: ["@scope/name"]
//       source: [name]            every rpm and deb built from that source package
//       release: 11               optional: that build of the version (rpm Release or Debian revision, before
//                                 any .dist suffix), not the newest build of it
//       reason: why it stays
// Anything else is refused rather than guessed at.
export function parseKeep(text) {
  const entries = [];
  let cur = null, seenRoot = false;
  const scalar = (s) => {
    s = s.trim();
    if (/^".*"$/.test(s) || /^'.*'$/.test(s)) return s.slice(1, -1);
    return s;
  };
  text.split('\n').forEach((raw, n) => {
    const line = raw.replace(/\s+#.*$/, '').replace(/^#.*$/, '');
    if (!line.trim()) return;
    const where = `keep.yml:${n + 1}`;
    if (/^keep:\s*$/.test(line)) { if (seenRoot) throw new Error(`${where}: a second keep:`); seenRoot = true; return; }
    if (!seenRoot) throw new Error(`${where}: expected "keep:" first`);
    const m = line.match(/^ {2}(- | {2})([a-z]+):\s*(.*)$/);
    if (!m) throw new Error(`${where}: not "  - key: value" or "    key: value": ${raw}`);
    if (m[1] === '- ') { cur = {}; entries.push(cur); }
    else if (!cur) throw new Error(`${where}: a key outside an entry`);
    const [, , key, value] = m;
    if (key in cur) throw new Error(`${where}: ${key} given twice`);
    if (key === 'version' || key === 'release' || key === 'reason') cur[key] = scalar(value);
    else if (key === 'rpm' || key === 'deb' || key === 'npm' || key === 'source') {
      const l = value.match(/^\[(.*)\]$/);
      if (!l) throw new Error(`${where}: ${key} must be an inline list [a, b]`);
      cur[key] = l[1].split(',').map(scalar).filter(Boolean);
    } else throw new Error(`${where}: unknown key ${key}`);
  });
  if (!seenRoot) throw new Error('keep.yml: no "keep:"');
  entries.forEach((e, k) => {
    const what = `keep.yml entry ${k + 1}`;
    if (!e.version) throw new Error(`${what}: no version`);
    if (!e.reason) throw new Error(`${what}: no reason`);
    if (!e.rpm && !e.deb && !e.npm && !e.source) throw new Error(`${what}: names no rpm, deb, npm or source package`);
  });
  return entries;
}

// a keep entry from channel/keep-list.txt carries where: "fedora/44" (or "fedora", or "*"); keep.yml's do not
export function whereMatches(where, repo) {
  if (!where || !repo || where === '*') return true;
  return repo === where || repo.startsWith(where + '/');
}

const globRe = (g) => new RegExp('^' + g.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');

// the pins of keep.yml that apply to one package name of one format
// source: the name of the source package a binary was built from; an entry's `source` list pins every binary
// built from those sources, in rpm and deb alike
export function pinsFor(keep, format, name, source, repo) {
  return keep.filter((e) => whereMatches(e.where, repo)).filter((e) => (e[format] || []).some((g) => globRe(g).test(name))
    || (format !== 'npm' && source && (e.source || []).includes(source)));
}

// the name of the source package of a binary: the Source of a deb, the name in the source RPM's file name
export const sourceName = (p) => (p.format === 'rpm' ? (p.source || '').replace(/-[^-]+-[^-]+\.src\.rpm$/, '') : p.source);

// a build is the pin's: its version, and its release when the pin names one (11 matches 11 and 11.fc44)
const pinned = (F, evr, pin) => {
  if (F.upstream(evr) !== pin.version) return false;
  if (!pin.release) return true;
  const r = F.release(evr);
  return r === pin.release || r.startsWith(pin.release + '.');
};

// ---------------------------------------------------------------- index parsing

const attr = (tag, a) => { const m = tag.match(new RegExp(`\\b${a}="([^"]*)"`)); return m ? m[1] : undefined; };
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const RPM_FLAG = { EQ: '=', LT: '<', LE: '<=', GT: '>', GE: '>=' };

function rpmEntries(block, section) {
  const m = block.match(new RegExp(`<rpm:${section}>([\\s\\S]*?)</rpm:${section}>`));
  if (!m) return [];
  return [...m[1].matchAll(/<rpm:entry\b[^>]*\/>/g)].map(([t]) => ({
    name: unxml(attr(t, 'name')),
    op: RPM_FLAG[attr(t, 'flags')],
    evr: attr(t, 'ver') === undefined ? undefined : { epoch: attr(t, 'epoch'), ver: attr(t, 'ver'), rel: attr(t, 'rel') },
  }));
}

// A rich dependency as dnf writes it: "(A >= 1 with A < 2)" is one provider that satisfies every term; "(A or B)"
// is alternatives; "(X and Y)" is two requirements. The result is a list of groups (each a list of alternatives,
// an alternative being {name, op, evr, and?: [more terms]}). Anything else (if, unless, else, without, a file
// path, nesting we do not read) returns null and stays with dnf.
function splitTop(s, word) {
  const parts = [];
  let depth = 0, from = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')') depth--;
    else if (depth === 0 && s.startsWith(word, i) && s[i - 1] === ' ' && s[i + word.length] === ' ') {
      parts.push(s.slice(from, i - 1));
      from = i + word.length + 1;
    }
  }
  parts.push(s.slice(from));
  return parts;
}
// a name may carry its own parentheses, pkgconfig(x): only a "(" at the start of a term is grouping
const unwrap = (s) => {
  s = s.trim();
  while (s.startsWith('(') && s.endsWith(')')) {
    let depth = 0, closes = -1;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') depth++;
      else if (s[i] === ')' && --depth === 0) { closes = i; break; }
    }
    if (closes !== s.length - 1) break;
    s = s.slice(1, -1).trim();
  }
  return s;
};
function richTerm(t) {
  const m = t.trim().match(/^([^\s()/]\S*)(?:\s+(>=|<=|=|<|>)\s+(\S+))?$/);
  if (!m) return null;
  if (!m[2]) return { name: m[1] };
  const e = m[3].match(/^(?:(\d+):)?([^-]*)(?:-(.*))?$/);
  return { name: m[1], op: m[2], evr: { epoch: e[1], ver: e[2], rel: e[3] } };
}
export function parseRich(text) {
  const s = unwrap(text);
  if (/\s(?:if|unless|else|without)\s/.test(s)) return null;
  const groups = [];
  for (const part of splitTop(s, 'and')) {
    const alts = [];
    for (const a of splitTop(unwrap(part), 'or')) {
      const inner = unwrap(a);
      if (/\s(?:and|or)\s/.test(inner)) return null;
      const terms = splitTop(inner, 'with').map(richTerm);
      if (terms.some((t) => !t)) return null;
      alts.push(terms.length > 1 ? { ...terms[0], and: terms.slice(1) } : terms[0]);
    }
    groups.push(alts);
  }
  return groups;
}

// "A (>= 1), A (<< 2)" says one A satisfies both: single-alternative groups naming the same package become one
// alternative that carries every term
export function mergeSameName(groups) {
  const out = [];
  const byName = new Map();
  for (const g of groups) {
    if (g.length !== 1) { out.push(g); continue; }
    const [alt] = g;
    const prev = byName.get(alt.name);
    if (!prev) { const copy = { ...alt, and: [...(alt.and || [])] }; byName.set(alt.name, copy); out.push([copy]); continue; }
    if (alt.op) prev.and.push({ name: alt.name, op: alt.op, evr: alt.evr });
    for (const t of alt.and || []) prev.and.push(t);
  }
  return out;
}

// one dnf repository directory: rpm/fedora/<release>/<dir>/repodata/primary.xml
export function parsePrimary(xml, repo, dir) {
  return [...xml.matchAll(/<package type="rpm">([\s\S]*?)<\/package>/g)].map(([, b]) => {
    const v = b.match(/<version [^>]*\/>/)[0];
    const arch = b.match(/<arch>([^<]*)<\/arch>/)[1];
    const name = b.match(/<name>([^<]*)<\/name>/)[1];
    const evr = { epoch: attr(v, 'epoch') || '0', ver: attr(v, 'ver'), rel: attr(v, 'rel') };
    const provides = rpmEntries(b, 'provides');
    if (arch !== 'src' && !provides.some((p) => p.name === name)) provides.push({ name, op: '=', evr });
    return {
      format: 'rpm', repo, dir, name, arch, evr,
      file: `${dir}/${unxml(b.match(/<location [^>]*href="([^"]*)"/)[1])}`,
      size: Number(attr((b.match(/<size [^>]*\/>/) || [''])[0], 'package') || 0),
      // the build time (seconds since the epoch), for the batch's oldest-first order; 0 when the index has none
      built: Number(attr((b.match(/<time [^>]*\/>/) || [''])[0], 'build') || 0),
      source: (b.match(/<rpm:sourcerpm>([^<]*)<\/rpm:sourcerpm>/) || [])[1] || null,
      provides,
      // a rich dependency is read by parseRich; if/unless/else and file paths are left to dnf
      requires: mergeSameName(rpmEntries(b, 'requires').flatMap((r) => {
        if (r.name.startsWith('/')) return [];
        if (r.name.startsWith('(')) return parseRich(r.name) || [];
        return [[r]];
      })),
    };
  });
}

function debRelations(field) {
  if (!field) return [];
  return field.split(',').map((group) => group.split('|').map((alt) => {
    const m = alt.trim().match(/^([^\s(:]+)(?::\S+)?\s*(?:\(\s*(<<|<=|=|>=|>>|<|>)\s*([^)\s]+)\s*\))?/);
    return { name: m[1], op: m[2], evr: m[3] };
  })).filter((g) => g.length);
}

// one flat apt repository: deb/debian/<suite>/Packages
export function parsePackages(text, repo) {
  return text.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean).map((stanza) => {
    const f = {};
    let last = null;
    for (const line of stanza.split('\n')) {
      if (/^\s/.test(line)) { if (last) f[last] += '\n' + line; continue; }
      const i = line.indexOf(':');
      last = line.slice(0, i);
      f[last] = line.slice(i + 1).trim();
    }
    const evr = f.Version;
    const provides = debRelations(f.Provides).map((g) => g[0]);
    provides.push({ name: f.Package, op: '=', evr });
    return {
      format: 'deb', repo, dir: f.Architecture, name: f.Package, arch: f.Architecture, evr,
      file: f.Filename.replace(/^\.\//, ''),
      size: Number(f.Size || 0),
      source: f.Source ? f.Source.split(' ')[0] : f.Package,
      provides,
      requires: mergeSameName([...debRelations(f['Pre-Depends']), ...debRelations(f.Depends)]),
    };
  });
}

// ---------------------------------------------------------------- the selection

const fmt = {
  rpm: {
    id: 'rpm',
    cmp: rpmEvrCmp,
    // the version a pin and "newest version" speak of: epoch and version, not the build
    vcmp: (a, b) => rpmEvrCmp({ epoch: a.epoch, ver: a.ver }, { epoch: b.epoch, ver: b.ver }),
    upstream: (evr) => evr.ver,
    release: (evr) => evr.rel,
    show: (evr) => `${evr.epoch && evr.epoch !== '0' ? evr.epoch + ':' : ''}${evr.ver}-${evr.rel}`,
    indep: 'noarch',
    satisfies(provide, req) {
      if (!req.op) return true;
      if (!provide.op || !provide.evr) return true; // an unversioned provide satisfies any version (rpm)
      const c = rpmEvrCmp(provide.evr, req.evr);
      return cmpOk(c, req.op, provide.op);
    },
  },
  deb: {
    id: 'deb',
    cmp: debVersionCmp,
    vcmp: (a, b) => {
      const x = parseDebVersion(a), y = parseDebVersion(b);
      return debVersionCmp(`${x.epoch}:${x.upstream}`, `${y.epoch}:${y.upstream}`);
    },
    upstream: (evr) => parseDebVersion(evr).upstream,
    release: (evr) => parseDebVersion(evr).revision,
    show: (evr) => evr,
    indep: 'all',
    satisfies(provide, req) {
      if (!req.op) return true;
      if (!provide.op || !provide.evr) return false; // apt: a versioned dependency needs a versioned provide
      return cmpOk(debVersionCmp(provide.evr, req.evr), req.op, provide.op);
    },
  },
};

// does a provide "= P" (c = P cmp R) satisfy a requirement "<op> R"; a provide with a range is treated by
// its bound, which is all our packages ever carry (=)
function cmpOk(c, op, pop = '=') {
  if (pop !== '=') return true;
  switch (op) {
    case '=': return c === 0;
    case '<': case '<<': return c < 0;
    case '<=': return c <= 0;
    case '>': case '>>': return c > 0;
    case '>=': return c >= 0;
    default: return true;
  }
}

// the packages that satisfy one requirement group of p on architecture a: any alternative, and an alternative
// with several terms (A >= 1 with A < 2) only by a package whose provides meet every one of them
function groupCandidates(F, providers, p, group, a) {
  const cands = new Set();
  for (const alt of group) {
    const terms = [alt, ...(alt.and || [])];
    for (const { pkg } of providers.get(alt.name) || []) {
      if (pkg === p || !(pkg.arch === a || pkg.arch === F.indep)) continue;
      if (terms.every((t) => pkg.provides.some((pr) => pr.name === t.name && F.satisfies(pr, t)))) cands.add(pkg);
    }
  }
  return [...cands];
}

const providerIndex = (binaries) => {
  const providers = new Map();
  for (const p of binaries) for (const pr of p.provides) {
    (providers.get(pr.name) || providers.set(pr.name, []).get(pr.name)).push({ pkg: p, pr });
  }
  return providers;
};

// The plan invariant: a kept binary installs. For every requirement of a kept binary that some package of the
// repository satisfies on that architecture, a kept package must satisfy it too. Returns one line per failure,
// naming the package, the requirement and the deleted satisfiers. keptFiles: the files the plan keeps.
export function uninstallable(pkgs, keptFiles) {
  return uninstallableRows(pkgs, keptFiles).map((r) => r.line);
}

function uninstallableRows(pkgs, keptFiles) {
  if (!pkgs.length) return [];
  const F = fmt[pkgs[0].format];
  const binaries = pkgs.filter((p) => p.arch !== 'src');
  const arches = [...new Set(binaries.map((p) => p.arch).filter((x) => x !== F.indep))].sort();
  const archList = arches.length ? arches : [F.indep];
  const providers = providerIndex(binaries);
  const show = (alt) => [alt, ...(alt.and || [])].map((t) => t.op ? `${t.name} ${t.op} ${t.evr.ver ?? t.evr}` : t.name).join(' with ');
  const out = new Map();
  for (const p of binaries) {
    if (!keptFiles.has(p.file)) continue;
    for (const group of p.requires) {
      for (const a of p.arch === F.indep ? archList : [p.arch]) {
        const cands = groupCandidates(F, providers, p, group, a);
        if (!cands.length || cands.some((c) => keptFiles.has(c.file))) continue;
        const line = `${p.format} ${p.repo} ${p.name} ${F.show(p.evr)} (${a}) requires ${group.map(show).join(' or ')}; its only satisfiers are deleted: ${cands.map((c) => `${c.name} ${F.show(c.evr)}`).join(', ')}`;
        if (!out.has(line)) out.set(line, { line, pkg: p, arch: a });
      }
    }
  }
  return [...out.values()];
}

// The same invariant, judged against the repository as it is: the plan refuses only what it NEWLY breaks. A
// dependent that already does not install before the plan (the solver below, on the whole index, untouched)
// is not the plan's doing: its line goes to `already` ("already uninstallable, unchanged") and does not fail
// the plan. Everything else stays in `refused`, exactly as uninstallable() reports it. (ruled 2026-11-16: a
// trixie/amd64 plugin-qualify retirement was refused over dependents apt could not install either way.)
//
// A requirement on a name the kept build's own cell serves, that no build of that cell satisfies (kept or deleted),
// is not the distribution's either: the cell lost the versions it needs (2026-11-25: a drop whose --cells left
// aarch64 unjudged took omx-clap-host 0.31, omx-clap-core and plugin-hostd 0.20 from fedora/45 aarch64 and left
// plugin-qualify 0.20.3 there; every plan after it passed it, until dnf refused it after a push). The plan cannot
// keep what is not there, so the build is named in `already` with the requirement and its cell; never a refusal.
// A name the cell does not serve at all (omx-clap-core there) stays the distribution's to the model: the same name
// served for another architecture is no proof (libjack-jackd2-0 is ours on trixie arm64, Debian's on amd64). The
// kept-install checks of prune.yml are the authority on those, before the push.
export function judgeUninstallable(pkgs, keptFiles, { installableBefore = installsBefore } = {}) {
  const refused = [], already = [];
  const memo = new Map();
  for (const r of uninstallableRows(pkgs, keptFiles)) {
    const k = `${r.pkg.file}\t${r.arch}`;
    if (!memo.has(k)) memo.set(k, installableBefore(pkgs, r.pkg, r.arch));
    if (memo.get(k)) refused.push(r.line);
    else already.push(`${r.pkg.format} ${r.pkg.repo} ${r.pkg.name} ${fmt[r.pkg.format].show(r.pkg.evr)} (${r.arch}): already uninstallable, unchanged`);
  }
  already.push(...unmetInCell(pkgs, keptFiles));
  return { refused, already: [...new Set(already)] };
}

// the kept binaries with a requirement whose every alternative names a package their own cell serves, and that no
// build of the cell satisfies, one line per requirement and architecture
export function unmetInCell(pkgs, keptFiles) {
  if (!pkgs.length) return [];
  const F = fmt[pkgs[0].format];
  const binaries = pkgs.filter((p) => p.arch !== 'src');
  const arches = [...new Set(binaries.map((p) => p.arch).filter((x) => x !== F.indep))].sort();
  const archList = arches.length ? arches : [F.indep];
  const providers = providerIndex(binaries);
  const inCell = (name, a) => (providers.get(name) || []).some(({ pkg }) => pkg.arch === a || pkg.arch === F.indep);
  const show = (alt) => [alt, ...(alt.and || [])].map((t) => t.op ? `${t.name} ${t.op} ${t.evr.ver ?? t.evr}` : t.name).join(' with ');
  const out = [];
  for (const p of binaries) {
    if (!keptFiles.has(p.file)) continue;
    for (const group of p.requires) {
      if (group.some((alt) => [alt, ...(alt.and || [])].every((t) => p.provides.some((pr) => pr.name === t.name && F.satisfies(pr, t))))) continue;
      for (const a of p.arch === F.indep ? archList : [p.arch]) {
        if (!group.every((alt) => inCell(alt.name, a))) continue; // an alternative the distribution may serve
        if (groupCandidates(F, providers, p, group, a).length) continue;
        out.push(`${p.format} ${p.repo} ${p.name} ${F.show(p.evr)} (${a}): already uninstallable, unchanged: requires ${group.map(show).join(' or ')}, which no build of ${p.repo} ${a} satisfies`);
      }
    }
  }
  return out;
}

// Does p install on architecture a from the repository as it is, the way the format's own installer resolves
// it? A small solver over the same satisfies and candidate rules as the invariant (groupCandidates): one build
// per package name, every requirement group met by a chosen build, alternatives tried in order and newest
// first, backtracking on a clash. p itself is named explicitly (name=version, as the apply's install check
// names it). apt installs a dependency at its candidate, the newest build of the name on that architecture,
// and never steps it back to an older one to meet a range ("Depends: x (<< 0.32~) but 0.32.3 is to be
// installed"), so for deb only candidates satisfy a dependency; dnf (libsolv) does step back, so for rpm any
// build may. A requirement no package of this repository provides (any architecture: libc6, rpmlib(...), a
// file) comes from the distribution and is assumed met; so is a group with any such alternative. A name the
// repository does provide must be met from it: the installer has nowhere else to take it. Breaks and
// Conflicts are not read, so a clash they cause counts as installable. A search that runs out of its step
// budget answers true (installable): every gap leaves the case a refusal, the judgement only relaxes on proof.
export function installsBefore(pkgs, p, a, { budget = 200000 } = {}) {
  const F = fmt[p.format];
  const binaries = pkgs.filter((x) => x.arch !== 'src');
  const providers = providerIndex(binaries);
  const owned = new Set(providers.keys());
  // deb: the candidate of each name on this architecture, the newest build of it (apt's Candidate)
  const candidate = new Map();
  if (F.id === 'deb') for (const x of binaries) if (x.arch === a || x.arch === F.indep) {
    const c = candidate.get(x.name);
    if (!c || F.cmp(x.evr, c.evr) > 0) candidate.set(x.name, x);
  }
  const pool = (x) => F.id !== 'deb' || candidate.get(x.name) === x;
  const chosen = new Map([[p.name, p]]);
  let steps = 0;
  const met = (group) => group.some((alt) => !owned.has(alt.name));
  const solve = (agenda) => {
    if (++steps > budget) throw new Error('budget');
    if (!agenda.length) return true;
    const [[who, group], ...rest] = agenda;
    if (met(group)) return solve(rest);
    const cands = groupCandidates(F, providers, who, group, a).filter((x) => x === p || pool(x));
    if (cands.includes(p) || cands.some((c) => chosen.get(c.name) === c)) return solve(rest);
    // a requirement a package meets by itself is met (groupCandidates leaves the package out)
    if (group.some((alt) => [alt, ...(alt.and || [])].every((t) => who.provides.some((pr) => pr.name === t.name && F.satisfies(pr, t))))) return solve(rest);
    for (const c of cands.filter((x) => !chosen.has(x.name)).sort((x, y) => F.cmp(y.evr, x.evr))) {
      chosen.set(c.name, c);
      if (solve([...rest, ...c.requires.map((g) => [c, g])])) return true;
      chosen.delete(c.name);
    }
    return false;
  };
  try { return solve(p.requires.map((g) => [p, g])); } catch (e) { if (e.message === 'budget') return true; throw e; }
}

// one repository: all the packages of one rpm/fedora/<release> (every dir) or one deb/debian/<suite>
//
// opts.newest: how many of the newest builds of every package are kept per architecture (default 1: the
// newest version, as before). opts.closure false skips the dependency closure (select.mjs --skip-closure, to
// watch the plan invariant fail). The owner's ruling of 2026-11-08 is 3, besides every pinned version.
// drop mode: delete every build of the named source package versions (all subpackages, architectures and the
// source) and keep everything else, whatever the age. A drop is name@version, the version without the release.
// name@version:<cell> scopes it to one cell: only that repository's builds of that architecture go (the source
// stays, the other suites, releases and architectures are not touched). A cell is <suite>/<arch> for deb
// (trixie|bookworm, amd64|arm64|all) or fedora/<rel>/<arch> for rpm (x86_64|aarch64|noarch|src). fedora/<rel>/src is
// that release's source rpms (SRPMS) of the version: a retired release (Fedora 44, owner 2026-12-05) goes whole only
// when its sources go too, and an architecture's cell never takes the source another architecture still uses.
// package=<binary>@<version>:<cell> is a binary entry: only that binary's build in that cell goes, never its
// source's other binaries or the source; the cell is required. A deb suite is one flat index for every
// architecture, so an Architecture: all binary has one listing: <suite>/all removes it for every architecture,
// and a binary entry that names an architecture for an all binary is refused (result.refused), not narrowed.
export const DROP_SUITES = ['bookworm', 'trixie'];
export const DROP_ARCHES = { deb: ['amd64', 'arm64', 'all'], rpm: ['x86_64', 'aarch64', 'noarch', 'src'] };

function parseCell(entry, cell) {
  const bad = (why) => new Error(`drop entry '${entry}': ${why}; a scope is <suite>/<arch> (suite ${DROP_SUITES.join('|')}, arch ${DROP_ARCHES.deb.join('|')}) or fedora/<rel>/<arch> (arch ${DROP_ARCHES.rpm.join('|')})`);
  const parts = cell.split('/');
  if (parts[0] === 'fedora') {
    if (parts.length !== 3) throw bad(`'${cell}' is not fedora/<rel>/<arch>`);
    const [, rel, arch] = parts;
    if (!/^\d+$/.test(rel)) throw bad(`'${rel}' is not a fedora release number`);
    if (!DROP_ARCHES.rpm.includes(arch)) throw bad(`'${arch}' is not an rpm architecture`);
    return { format: 'rpm', repo: `fedora/${rel}`, arch };
  }
  if (parts.length !== 2) throw bad(`'${cell}' is not suite/arch`);
  const [suite, arch] = parts;
  if (!DROP_SUITES.includes(suite)) throw bad(`'${suite}' is not a deb suite`);
  if (!DROP_ARCHES.deb.includes(arch)) throw bad(`'${arch}' is not a deb architecture`);
  return { format: 'deb', repo: `debian/${suite}`, arch };
}

export function parseDrop(text) {
  return String(text || '').split(/[,\s]+/).filter(Boolean).map((d) => {
    if (d.startsWith('package=')) {
      const m = d.slice('package='.length).match(/^([^@:\s]+)@([^@:\s]+):(.+)$/);
      if (!m) throw new Error(`drop entry '${d}' is not package=<binary>@<version>:<cell>`);
      return { binary: m[1], version: m[2], scope: parseCell(d, m[3]) };
    }
    const i = d.lastIndexOf('@');
    if (i < 1 || i === d.length - 1) throw new Error(`drop entry '${d}' is not name@version`);
    const name = d.slice(0, i), rest = d.slice(i + 1);
    const c = rest.indexOf(':');
    if (c < 0) return { name, version: rest };
    if (c === 0) throw new Error(`drop entry '${d}' is not name@version`);
    return { name, version: rest.slice(0, c), scope: parseCell(d, rest.slice(c + 1)) };
  });
}

const inCell = (p, s) => !s || (p.format === s.format && p.repo === s.repo && p.arch === s.arch);

const dropEntry = (d) => d.binary
  ? `package=${d.binary}@${d.version}:${d.scope.format === 'rpm' ? `${d.scope.repo}/${d.scope.arch}` : `${d.scope.repo.replace(/^debian\//, '')}/${d.scope.arch}`}`
  : d.name + '@' + d.version;

// the entry that drops p: a source entry first, then a binary one; undefined when none does
const dropFor = (F, p, drops) => {
  const src = p.arch === 'src' ? p.name : sourceName(p);
  const v = F.upstream(p.evr);
  return drops.find((d) => !d.binary && d.name === src && v === d.version && inCell(p, d.scope))
    || drops.find((d) => d.binary && p.arch !== 'src' && d.binary === p.name && v === d.version && inCell(p, d.scope));
};

export const dropMatches = (F, p, drops) => !!dropFor(F, p, drops);

function selectDrop(pkgs, F, drops) {
  const out = { keep: [], delete: [], notes: [], refused: [] };
  // a flat deb index lists an Architecture: all binary once for every architecture: an entry naming one
  // architecture for it cannot remove that architecture's listing alone, and is refused rather than narrowed
  for (const d of drops) {
    if (!d.binary || F.id !== 'deb' || d.scope.format !== 'deb' || d.scope.repo !== pkgs[0].repo || d.scope.arch === F.indep) continue;
    for (const p of pkgs) {
      if (p.name === d.binary && p.arch === F.indep && F.upstream(p.evr) === d.version) {
        out.refused.push(`${dropEntry(d)}: ${p.name} ${F.show(p.evr)} is Architecture: ${F.indep} in ${p.repo}, a flat index: one listing for every architecture; drop it with ${p.repo.split('/').pop()}/${F.indep}, which removes it for all of them`);
      }
    }
  }
  for (const p of pkgs) {
    const row = { format: p.format, repo: p.repo, dir: p.dir, file: p.file, name: p.name, arch: p.arch, version: F.show(p.evr), source: p.source, size: p.size || 0, built: p.built || 0 };
    const d = dropFor(F, p, drops);
    if (d && d.binary) out.delete.push({ ...row, reason: `binary entry ${dropEntry(d)}` });
    else if (d) out.delete.push(row);
    else out.keep.push({ ...row, reason: 'not dropped' });
  }
  return out;
}

export function selectRepo(pkgs, keep, opts = {}) {
  const newestN = opts.newest || 1;
  if (!pkgs.length) return { keep: [], delete: [], notes: [] };
  const F = fmt[pkgs[0].format];
  if (opts.drop && opts.drop.length) return selectDrop(pkgs, F, opts.drop);
  const kept = new Map(); // file -> reason
  const notes = [];
  const mark = (p, why) => { if (!kept.has(p.file)) kept.set(p.file, why); };
  const binaries = pkgs.filter((p) => p.arch !== 'src');
  const arches = [...new Set(binaries.map((p) => p.arch).filter((a) => a !== F.indep))].sort();
  const forArch = (p, a) => p.arch === a || p.arch === F.indep;
  const best = (list) => list.reduce((x, y) => {
    const c = F.cmp(x.evr, y.evr);
    if (c) return c > 0 ? x : y;
    if (x.arch !== y.arch) return x.arch === F.indep ? y : x; // the architecture's own build wins a tie
    return x.file < y.file ? x : y;
  });
  // with no architecture-specific build at all, the independent ones are their own architecture
  const archList = arches.length ? arches : [F.indep];

  const byName = new Map();
  for (const p of binaries) (byName.get(p.name) || byName.set(p.name, []).get(p.name)).push(p);

  for (const [name, builds] of byName) {
    const newest = builds.reduce((x, y) => (F.vcmp(x.evr, y.evr) >= 0 ? x : y));
    const targets = [{ evr: newest.evr, why: 'newest', isNewest: true }];
    // the N newest builds of the package, per architecture (a build is one version-release)
    if (newestN > 1) {
      for (const a of archList) {
        const own = builds.filter((b) => forArch(b, a)).sort((x, y) => F.cmp(y.evr, x.evr) || (x.file < y.file ? -1 : 1));
        const seen = [];
        for (const b of own) {
          if (seen.some((e) => F.cmp(e, b.evr) === 0)) continue;
          seen.push(b.evr);
          if (seen.length > newestN) break;
          mark(b, `one of the newest ${newestN} builds`);
        }
      }
    }
    for (const pin of pinsFor(keep, F.id, name, sourceName(builds[0]), pkgs[0].repo)) {
      const hit = builds.find((b) => pinned(F, b.evr, pin));
      if (hit && (pin.release || F.vcmp(hit.evr, newest.evr) !== 0)) targets.push({ evr: hit.evr, exact: !!pin.release, why: `pinned: ${pin.reason}` });
    }
    for (const t of targets) {
      for (const a of archList) {
        const own = builds.filter((b) => forArch(b, a));
        if (!own.length) continue;
        const same = own.filter((b) => (t.exact ? F.cmp : F.vcmp)(b.evr, t.evr) === 0);
        if (same.length) mark(best(same), t.why);
        else if (t.isNewest) {
          const fb = best(own);
          mark(fb, `newest for ${a}: ${F.upstream(newest.evr)} has no ${a} build`);
          notes.push(`${name}: ${a} has no build of ${F.upstream(newest.evr)}, keeps ${F.show(fb.evr)}`);
        }
      }
    }
  }

  // a kept architecture-independent binary whose exact dependency (name (= X)) has no build of X on an architecture
  // of this repository is uninstallable there, and so is its l10n-style sibling of a main that was retired:
  // it goes with the main (2026-11-16: plugin-qualify-l10n-* kept as the newest of their own name over a
  // plugin-qualify 0.20.4 that trixie/amd64 never had). A pinned one stays; the closure below still keeps
  // what a kept package needs.
  const exactProviders = providerIndex(binaries);
  for (const p of binaries) {
    if (p.arch !== F.indep || !kept.has(p.file)) continue;
    if (pinsFor(keep, F.id, p.name, sourceName(p), p.repo).some((pin) => pinned(F, p.evr, pin))) continue;
    const orphaned = p.requires.some((group) => group.length === 1 && group[0].op === '=' && !(group[0].and || []).length
      && exactProviders.has(group[0].name)
      && archList.some((a) => !groupCandidates(F, exactProviders, p, group, a).length));
    if (!orphaned) continue;
    kept.delete(p.file);
    notes.push(`${p.name}: ${F.show(p.evr)} is dropped, its exact dependency has no build on every architecture`);
  }

  // the batch (#35): what is outside it stays this run, before the closure, so a build of the batch that a staying
  // package needs stays too and the plan never breaks what it was told to leave alone
  if (opts.batch) for (const p of pkgs) if (!opts.batch.names.has(batchKey(p))) mark(p, opts.batch.why);

  // what a kept package needs and only a deleted package would provide stays as well
  const providers = providerIndex(binaries);
  const byFile = new Map(pkgs.map((p) => [p.file, p]));
  for (let changed = opts.closure !== false; changed;) {
    changed = false;
    for (const file of [...kept.keys()]) {
      const p = byFile.get(file);
      if (p.arch === 'src') continue;
      for (const group of p.requires) {
        for (const a of p.arch === F.indep ? archList : [p.arch]) {
          const cands = groupCandidates(F, providers, p, group, a);
          if (!cands.length || cands.some((c) => kept.has(c.file))) continue;
          const need = best(cands);
          // the plan names whose closure keeps it: "kept for plugin-qualify-0.20.3-1.fc45 (aarch64)"
          mark(need, `kept for ${p.name}-${F.show(p.evr)} (${a})`);
          changed = true;
        }
      }
    }
  }

  // sources: the ones a kept binary was built from, and the newest of each name
  const sources = pkgs.filter((p) => p.arch === 'src');
  if (sources.length) {
    const built = new Set(binaries.filter((p) => kept.has(p.file)).map((p) => p.source));
    const srcByName = new Map();
    for (const s of sources) (srcByName.get(s.name) || srcByName.set(s.name, []).get(s.name)).push(s);
    for (const list of srcByName.values()) {
      for (const s of list) if (built.has(s.file.split('/').pop())) mark(s, 'source of a kept package');
      mark(best(list), 'newest source');
    }
  }

  // apt takes the highest version of a dependency it can see and does not step back when an upper bound
  // (libplugin-hostd-protocol0 (<< 0.4~)) rules it out: installing omx-clap-host 0.29.0 fails on a channel that
  // still serves protocol 0.4.4, pruned or not. A kept deb therefore carries `needs`: the exact older builds
  // apt has to be told to install beside it, for the check that every kept version installs (expect.mjs).
  const needsOf = (p) => {
    const needs = new Set();
    for (const group of p.requires) {
      for (const a of p.arch === F.indep ? archList : [p.arch]) {
        const ok = groupCandidates(F, providers, p, group, a).filter((c) => kept.has(c.file));
        if (!ok.length) continue;
        const top = (name) => (providers.get(name) || []).map((x) => x.pkg).filter((c) => c.name === name && kept.has(c.file) && forArch(c, a))
          .reduce((x, y) => (!x || F.cmp(y.evr, x.evr) > 0 ? y : x), null);
        if (group.some((alt) => ok.includes(top(alt.name)))) continue;
        const pin = best(ok);
        needs.add(`${pin.name}=${F.show(pin.evr)}`);
      }
    }
    return [...needs].sort();
  };
  const out = { keep: [], delete: [], notes };
  for (const p of pkgs) {
    const row = { format: p.format, repo: p.repo, dir: p.dir, file: p.file, name: p.name, arch: p.arch, version: F.show(p.evr), source: p.source, size: p.size || 0, built: p.built || 0 };
    if (F.id === 'deb' && kept.has(p.file) && p.arch !== 'src') { const needs = needsOf(p); if (needs.length) row.needs = needs; }
    if (kept.has(p.file)) out.keep.push({ ...row, reason: kept.get(p.file) });
    else out.delete.push(row);
  }
  return out;
}

// pins that match no package of any repository: keep.yml is out of date, or names a package wrongly
export function unusedPins(keep, allPkgs) {
  const out = [];
  for (const e of keep) for (const format of ['rpm', 'deb']) for (const g of e[format] || []) {
    const re = globRe(g);
    const hit = allPkgs.some((p) => p.format === format && p.arch !== 'src' && re.test(p.name) && fmt[format].upstream(p.evr) === e.version);
    if (!hit) out.push(`${format} ${g} ${e.version}: no such package in any repository`);
  }
  // a source pin holds in every format that builds that source at all: a format that has the source but not
  // the pinned version is named on its own
  for (const e of keep) for (const src of e.source || []) {
    const v = `${e.version}${e.release ? '-' + e.release : ''}`;
    const of = allPkgs.filter((p) => p.arch !== 'src' && sourceName(p) === src);
    if (!of.length) { out.push(`source ${src} ${v}: no such package in any repository`); continue; }
    for (const format of ['rpm', 'deb']) {
      const mine = of.filter((p) => p.format === format);
      if (mine.length && !mine.some((p) => pinned(fmt[format], p.evr, e))) out.push(`source ${src} ${v}: no ${format} build of it`);
    }
  }
  return out;
}

// the pins a plan would break: per repository, package and architecture, a pinned version that exists
// and of which no build is kept. keptPaths: the plan's kept paths (rpm/<repo>/<file>, deb/<repo>/<file>)
export function pinsLost(keep, allPkgs, keptPaths) {
  const groups = new Map();
  for (const p of allPkgs) {
    if (p.arch === 'src') continue;
    for (const e of pinsFor(keep, p.format, p.name, sourceName(p), p.repo)) {
      if (!pinned(fmt[p.format], p.evr, e)) continue;
      const k = `${p.format} ${p.repo} ${p.name}.${p.arch} ${e.version}${e.release ? '-' + e.release : ''}`;
      (groups.get(k) || groups.set(k, { reason: e.reason, paths: [] }).get(k)).paths.push(`${p.format}/${p.repo}/${p.file}`);
    }
  }
  return [...groups].filter(([, g]) => !g.paths.some((f) => keptPaths.has(f))).map(([k, g]) => `${k}: ${g.reason}`);
}

// ---------------------------------------------------------------- npm

export const DEPRECATION = 'superseded; nobody uses this version';

// packument: the registry document of the package ({versions, 'dist-tags'}). Stage 1 of the prune only
// deprecates: a deprecated version still installs, so a pin nobody listed here keeps working, while an
// unpublished one is gone for good and npm never lets that version number be published again.
export function selectNpm(name, packument, keep) {
  const versions = Object.keys(packument.versions || {}).sort(semverCmp);
  const stable = versions.filter((v) => !v.includes('-'));
  const newest = (stable.length ? stable : versions).at(-1);
  const keepSet = new Map([[newest, 'newest']]);
  const latest = packument['dist-tags']?.latest;
  if (latest && latest !== newest) keepSet.set(latest, 'the latest dist-tag');
  for (const pin of pinsFor(keep, 'npm', name)) if (versions.includes(pin.version) && !keepSet.has(pin.version)) keepSet.set(pin.version, `pinned: ${pin.reason}`);
  const out = { name, keep: [], deprecate: [], already: [] };
  for (const v of versions) {
    if (keepSet.has(v)) out.keep.push({ version: v, reason: keepSet.get(v) });
    else if (packument.versions[v].deprecated) out.already.push({ version: v, deprecated: packument.versions[v].deprecated });
    else out.deprecate.push({ version: v });
  }
  return out;
}

// ---------------------------------------------------------------- the report

// per package and format: what stays and what goes, the architectures of one build folded into one line
// The newest-N guard, checked on the plan apart from the selection that made it (#35): none of the n newest builds
// (version-release) of a package for an architecture of its repository loses its every file. Returns one line per
// violation, naming package, build and architecture; the caller refuses the plan on any. `exempt` holds
// "<name> <version>" of builds the selection itself drops on purpose (an indep build whose exact dependency has no
// build on every architecture, named in its notes).
export function newestDeleted(pkgs, deletedFiles, n, exempt = new Set()) {
  if (!pkgs.length) return [];
  const F = fmt[pkgs[0].format];
  const binaries = pkgs.filter((p) => p.arch !== 'src');
  const arches = [...new Set(binaries.map((p) => p.arch).filter((a) => a !== F.indep))].sort();
  const archList = arches.length ? arches : [F.indep];
  const out = new Set();
  const byName = new Map();
  for (const p of binaries) (byName.get(p.name) || byName.set(p.name, []).get(p.name)).push(p);
  for (const [name, builds] of byName) {
    for (const a of archList) {
      const own = builds.filter((b) => b.arch === a || b.arch === F.indep);
      const top = [];
      for (const b of [...own].sort((x, y) => F.cmp(y.evr, x.evr))) {
        if (top.some((e) => F.cmp(e, b.evr) === 0)) continue;
        if (top.length === n) break;
        top.push(b.evr);
      }
      // a build is deleted when no file of it is left for the architecture: a duplicate file of a kept build (the
      // same version-release twice in the index) may go
      for (const e of top) {
        const files = own.filter((b) => F.cmp(e, b.evr) === 0);
        if (files.some((b) => !deletedFiles.has(b.file)) || exempt.has(`${name} ${F.show(e)}`)) continue;
        for (const b of files) out.add(`${b.repo} ${name} ${F.show(b.evr)} (${b.arch}): one of the newest ${n} builds for ${a}`);
      }
    }
  }
  return [...out].sort();
}

// The batch: a scheduled prune deletes the old builds of a few packages per run, never the whole backlog at once
// (owner, 2026-12-03: keep 2, remove slowly, #35). A package is a package name as dnf and apt list it (a binary
// package's name; a source rpm's, its source name), the unit the owner counts the backlog in.
// pickBatch(rows, n) orders the packages that have something to delete by the oldest build time among their
// deletions (rpm metadata carries it; a deb takes the oldest rpm build of its source package, and one with no rpm
// build at all comes after every dated one), then by name, and returns the first n.
// selectRepo's batch option keeps everything outside the named packages, before its closure.
export const batchKey = (row) => row.name;
const ageKey = (row) => (row.arch === 'src' ? row.name : sourceName(row) || row.name);
export function pickBatch(deletions, n, all = deletions) {
  const bySource = new Map();
  for (const r of all) { const k = ageKey(r); if (r.built && !(bySource.get(k) <= r.built)) bySource.set(k, r.built); }
  const oldest = new Map();
  for (const r of deletions) {
    const k = batchKey(r), t = r.built || bySource.get(ageKey(r)) || Infinity;
    if (!oldest.has(k) || t < oldest.get(k)) oldest.set(k, t);
  }
  return [...oldest].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).slice(0, n).map(([k]) => k);
}

export function report(results) {
  const lines = [];
  const groups = new Map();
  for (const r of results) for (const [verdict, rows] of [['keep', r.keep], ['delete', r.delete]]) {
    for (const row of rows) {
      const key = `${row.format} ${row.repo} ${row.name}${row.arch === 'src' ? ' (source)' : ''}`;
      if (!groups.has(key)) groups.set(key, new Map());
      const g = groups.get(key);
      const k = `${verdict} ${row.version}`;
      if (!g.has(k)) g.set(k, { verdict, version: row.version, arches: new Set(), reason: row.reason });
      g.get(k).arches.add(row.arch);
    }
  }
  for (const key of [...groups.keys()].sort()) {
    const [format] = key.split(' ');
    const F = fmt[format];
    lines.push(key);
    const rows = [...groups.get(key).values()].sort((a, b) => -F.cmp(evrOf(format, a.version), evrOf(format, b.version)) || a.verdict.localeCompare(b.verdict));
    for (const r of rows) {
      lines.push(`  ${r.verdict.padEnd(6)} ${r.version.padEnd(28)} ${[...r.arches].sort().join(',').padEnd(16)}${r.reason ? ' ' + r.reason : ''}`);
    }
  }
  return lines.join('\n');
}

function evrOf(format, shown) {
  if (format === 'deb') return shown;
  const m = shown.match(/^(?:(\d+):)?(.*)-([^-]*)$/);
  return { epoch: m[1] || '0', ver: m[2], rel: m[3] };
}
