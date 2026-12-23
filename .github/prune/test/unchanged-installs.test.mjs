// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
//
//   node --test .github/prune/test/
//
// The kept-install checks install for real only what the plan can change. same-rpm.py and same-deb.sh name the rest:
// the installs the package manager's own solver resolves to the same packages with the plan's deletions masked and
// without. Installing all of them ran past the job's 60 minutes on 2026-12-21, and nothing was pruned from then on.
//
// Here dnf's library and apt are stand-ins over one small channel: app needs lib (2 is kept, 1 is deleted), old pins
// lib 1, loose takes either, gone needs a package nobody has. The real ones run in the workflow's own jobs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scratch } from './scratch.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const workflow = fs.readFileSync(path.join(here, '..', '..', 'workflows', 'prune.yml'), 'utf8');
const job = (name) => workflow.split(/\n(?=  [\w-]+:\n)/).find((b) => b.startsWith(`  ${name}:\n`));

// what each spec may resolve to, best first: the first choice with no masked build is taken
const rpm = {
  served: ['lib-1-1.fc45.x86_64', 'lib-2-1.fc45.x86_64'],
  choices: {
    'app-1-1.fc45.x86_64': [['app-1-1.fc45.x86_64', 'lib-2-1.fc45.x86_64']],
    'old-1-1.fc45.x86_64': [['old-1-1.fc45.x86_64', 'lib-1-1.fc45.x86_64']],
    'loose-1-1.fc45.x86_64': [['loose-1-1.fc45.x86_64', 'lib-1-1.fc45.x86_64'], ['loose-1-1.fc45.x86_64', 'lib-2-1.fc45.x86_64']],
    'gone-1-1.fc45.x86_64': [],
    'here-1-1.fc45.x86_64': [[]],
  },
};
const deb = {
  served: ['lib=1', 'lib=2'],
  choices: {
    'app=1': [['app=1', 'lib=2']],
    'app=1 app-data=1': [['app=1', 'app-data=1', 'lib=2']],
    'old=1': [['old=1', 'lib=1']],
    'loose=1': [['loose=1', 'lib=1'], ['loose=1', 'lib=2']],
    'gone=1': [],
    'here=1': [[]],
  },
};

const LIBDNF5 = `
import json, os
from types import SimpleNamespace as NS
W = json.load(open(os.environ["WORLD"]))
class Base:
    def __init__(self): self.c = NS(excludepkgs=())
    def load_config(self): pass
    def get_config(self): return self.c
    def setup(self): self.masks = () if W.get("deaf") else self.c.excludepkgs
    def get_repo_sack(self): return NS(create_repos_from_system_configuration=lambda: None, load_repos=lambda: None)
class PackageQuery:
    def __init__(self, b): self.found = [n for n in W["served"] if n not in b.masks]
    def filter_available(self): pass
    def filter_nevra(self, names): self.found = [n for n in self.found if n in names]
    def empty(self): return not self.found
class Goal:
    def __init__(self, b): self.b = b
    def add_install(self, spec): self.spec = spec
    def resolve(self):
        for c in W["choices"][self.spec]:
            if not set(c) & set(self.b.masks):
                rows = [NS(get_action=lambda: 1, get_package=lambda n=n: NS(get_nevra=lambda: n)) for n in c]
                return NS(get_problems=lambda: 0, get_transaction_packages=lambda: rows)
        return NS(get_problems=lambda: 4, get_transaction_packages=lambda: [])
base = NS(Base=Base, Goal=Goal, GoalProblem_NO_PROBLEM=0)
rpm = NS(PackageQuery=PackageQuery)
`;

// apt-get and apt-cache in one: the preferences directory of -o, or the system's (PREFS), and of it only *.pref
const APT = `#!${process.execPath}
const fs = require('fs'), path = require('path');
const W = JSON.parse(fs.readFileSync(process.env.WORLD, 'utf8'));
let dir = process.env.PREFS; const words = [];
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === '-o') dir = process.argv[++i].replace('Dir::Etc::PreferencesParts=', '');
  else if (!a.startsWith('-')) words.push(a);
}
const pins = fs.readdirSync(dir).filter((f) => f.endsWith('.pref')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\\n');
const masked = [...pins.matchAll(/Package: (\\S+)\\nPin: version (\\S+)\\nPin-Priority: -1/g)].map((m) => m[1] + '=' + m[2]);
const [verb, ...specs] = words;
if (verb === 'policy') {
  console.log(specs[0] + ':\\n  Version table:');
  for (const b of W.served) if (b.startsWith(specs[0] + '=')) console.log('     ' + b.split('=')[1] + ' ' + (masked.includes(b) ? -1 : 500) + '\\n        500 https://example.org ./ Packages');
} else {
  const c = W.choices[specs.join(' ')].find((x) => !x.some((b) => masked.includes(b)));
  if (!c) process.exit(100);
  for (const b of c) console.log('Inst ' + b);
}
`;

const run = (format, world, expect, { prefName = 'prune-plan.pref' } = {}) => {
  const dir = scratch(`same-${format}-`);
  fs.writeFileSync(path.join(dir, 'world.json'), JSON.stringify(world));
  fs.writeFileSync(path.join(dir, 'expect.txt'), expect.map((l) => `${l}\n`).join(''));
  const env = { ...process.env, WORLD: path.join(dir, 'world.json'), PYTHONDONTWRITEBYTECODE: '1' };
  let r;
  if (format === 'rpm') {
    fs.mkdirSync(path.join(dir, 'py', 'libdnf5'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'py', 'libdnf5', '__init__.py'), LIBDNF5);
    r = spawnSync('python3', [path.join(here, '..', 'same-rpm.py'), path.join(dir, 'expect.txt')], { env: { ...env, PYTHONPATH: path.join(dir, 'py') }, encoding: 'utf8' });
  } else {
    const prefs = path.join(dir, 'preferences.d');
    for (const d of ['bin', 'preferences.d']) fs.mkdirSync(path.join(dir, d));
    for (const t of ['apt-get', 'apt-cache']) fs.writeFileSync(path.join(dir, 'bin', t), APT, { mode: 0o755 });
    const masks = expect.filter((l) => l.startsWith('mask ')).map((l) => l.split(' '));
    fs.writeFileSync(path.join(prefs, prefName), masks.map(([, n, v]) => `Package: ${n}\nPin: version ${v}\nPin-Priority: -1\n\n`).join(''));
    r = spawnSync('bash', [path.join(here, '..', 'same-deb.sh'), path.join(dir, 'expect.txt'), path.join(prefs, prefName)],
      { env: { ...env, TMPDIR: dir, PREFS: prefs, PATH: `${path.join(dir, 'bin')}:${process.env.PATH}` }, encoding: 'utf8' });
  }
  return { status: r.status, same: r.stdout.split('\n').filter(Boolean), err: r.stderr };
};

const installs = (world) => Object.keys(world.choices).map((s) => `install ${s.replaceAll(' ', ',')}`);

test('rpm: only an install the masks leave as it was is named; a broken, a changed and an impossible one are not', () => {
  const r = run('rpm', rpm, [...installs(rpm), 'newest lib 2-1.fc45', 'mask lib-1-1.fc45.x86_64']);
  assert.equal(r.status, 0, r.err);
  assert.deepEqual(r.same, ['app-1-1.fc45.x86_64']);
});

test('deb: the same, and an install of several packages keeps its line', () => {
  const r = run('deb', deb, [...installs(deb), 'newest lib 2', 'mask lib 1']);
  assert.equal(r.status, 0, r.err);
  assert.deepEqual(r.same, ['app=1', 'app=1,app-data=1']);
});

test('a plan that deletes nothing in the cell changes no install that works', () => {
  const r = run('rpm', rpm, installs(rpm));
  assert.equal(r.status, 0, r.err);
  assert.deepEqual(r.same, ['app-1-1.fc45.x86_64', 'old-1-1.fc45.x86_64', 'loose-1-1.fc45.x86_64']);
  const d = run('deb', deb, installs(deb));
  assert.equal(d.status, 0, d.err);
  assert.deepEqual(d.same, ['app=1', 'app=1,app-data=1', 'old=1', 'loose=1']);
});

test('masks that are not in force are refused: without them every install would look unchanged', () => {
  const r = run('rpm', { ...rpm, deaf: true }, [...installs(rpm), 'mask lib-1-1.fc45.x86_64']);
  assert.equal(r.status, 1);
  assert.deepEqual(r.same, []);
  assert.match(r.err, /lib-1-1\.fc45\.x86_64 is still seen with the masks/);
  // apt reads no file of the directory that is not named .pref
  const d = run('deb', deb, [...installs(deb), 'mask lib 1'], { prefName: 'prune-plan.txt' });
  assert.equal(d.status, 1);
  assert.deepEqual(d.same, []);
  assert.match(d.err, /lib 1 has priority '500' with the plan's pins/);
});

test('a mask of a build the channel does not serve is refused: the plan is of another tree', () => {
  const r = run('rpm', rpm, [...installs(rpm), 'mask lib-0-1.fc45.x86_64']);
  assert.equal(r.status, 1);
  assert.deepEqual(r.same, []);
  assert.match(r.err, /lib-0-1\.fc45\.x86_64 is not in the channel as served/);
  const d = run('deb', deb, [...installs(deb), 'mask lib 0']);
  assert.equal(d.status, 1);
  assert.deepEqual(d.same, []);
});

test('a drop run has no install lines: nothing is asked', () => {
  assert.deepEqual(run('rpm', rpm, ['newest lib 2-1.fc45', 'mask lib-1-1.fc45.x86_64']), { status: 0, same: [], err: '' });
  assert.deepEqual(run('deb', deb, ['newest lib 2', 'mask lib 1']), { status: 0, same: [], err: '' });
});

test('prune.yml: a helper without an answer stops the check, and only a named line skips its install', () => {
  for (const [name, helper] of [['verify-dnf', 'python3 .github/prune/same-rpm.py expect.txt'], ['verify-apt', '.github/prune/same-deb.sh expect.txt "$pref"']]) {
    const text = job(name);
    const line = text.split('\n').find((l) => l.trim().startsWith(helper));
    assert.ok(line, `${name} runs ${helper}`);
    assert.match(line, /> same\.txt \|\| \{ echo "::error::[^"]+"; exit 1; \}$/);
    // after the masks, before the loop
    assert.ok(text.indexOf(line) > text.indexOf('echo "masked ') && text.indexOf(line) < text.indexOf('while read -r what a b'), name);
    assert.equal(text.split('same.txt').length, 3, `${name}: written once, read once`);
    assert.ok(text.includes('if grep -qxF -- "$a" same.txt; then echo "unchanged  $a"; continue; fi\n'), name);
  }
  assert.match(job('verify-dnf'), /dnf install -y [^\n]*\bpython3-libdnf5\b/);
});
