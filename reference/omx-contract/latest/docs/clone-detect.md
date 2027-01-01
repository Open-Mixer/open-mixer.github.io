# The clone detector

`omx-clone-detect` finds the code a repository holds more than once. It is `tools/clone-detect.mjs`, installed by the
omx-contract package, and one copy serves every repository.

A **clone** is a run of 30 or more equal tokens at two places. Comments are left out, and every string and every number is
the same token as any other, so a copy with other texts in it is still a copy. Names are compared as written: a function of
the same shape with other names is not a clone.

## What is read

The files git lists, in TypeScript, JavaScript, Vue (the scripts and the template), C, C++, Python, shell and awk. A clone
in Python, shell or awk is listed and fails nothing.

Left out: `.d.ts` files; files whose first lines say they are generated; the folders nobody ships (the list
`omx-contract-ratchet` uses: `vendor`, `fixtures`, `build` and so on); the folders `generated`, `golden`, `oracle`,
`upstream`, `notes` and `vectors`; `.fixture.` files.

Product code and test code are two populations, and no clone is told between them. A run reads the product; with `--tests`
it reads the tests, and only them.

## The modes

| call | what it does |
|---|---|
| `omx-clone-detect` | lists the clones by copied text, the one whose cure removes the most first; exits 0 |
| `omx-clone-detect --check` | holds them to the baseline: a clone outside it fails, and so does a row that holds no more |
| `omx-clone-detect --package <dir>` | the same, for the clones with a side in `<dir>` |
| `omx-clone-detect --changed <ref>` | fails on a clone outside the baseline with a side on a line changed since the merge base with `<ref>`; works without a baseline |
| `omx-clone-detect --cut <path>` | writes a first baseline; refused when the file is there |
| `omx-clone-detect --drain` | takes out the rows that hold no more; refused while a clone is outside the baseline |
| `omx-clone-detect --across <dir> <dir>...` | lists the clones two repositories share |
| `omx-clone-detect --self-test` | judges planted clones and near misses |

In the list, a group whose places all lie inside groups above it is only counted. `--exclude <glob>` leaves paths out and
`--src <glob>` reads only some; `*` stays within one folder's name, `**` crosses folders, and a folder means all it holds. A
pattern that matches no file is refused, since it reads as a rule and does nothing.

## The baseline

`clone-baseline.json`, at the top of the repository, holds the clones that stood when it was cut. It only shrinks.

- `regions`: a row for each clone. Its identity is the two files and `contentHash`, the hash of the copied tokens. The
  lines are a hint, so an edit above a clone changes nothing. `verdict` and `reason` are for the reader.
- `minTokens`, `scanned` and `exclude`: what `--min-tokens`, `--src` and `--exclude` say, for every run.
- `sharedComponents`: the Vue components many places share: every one of `folder`, and, where `spec` names a page, those
  of its `shared-components` block, each of which has a file under `among`.

## What is no copy

Some equal runs are no copy of code. They are counted and never listed:

| class | the run |
|---|---|
| `literal-declaration` | a table of literals: no call, no operator, no name as a value; the heads `ReadonlySet<string> = new Set([` and `Readonly<Record<string, string>> =` belong to it |
| `c-preprocessor-preamble` | the top of a C file: directives, and the paths and names they carry |
| `atom-call` | inside the start tag of a shared component: two users of one component write the same attributes |
| `prototype-echo` | a prototype in `x.h` and its definition in `x.c` |
| `literal-heavy-enum-map` | half its tokens or more are strings and numbers |
| `barrel-reexport-list` | two `index.ts` files that only re-export |
| `declarative-table-adjacent-rows` | a row that stands three times or more in its own file (`--within-file`) |
| `typed-debt-table` | part of a `const NAME: DebtEntry[]` table |

A message reference keeps its key: `t('channel.gain')` is one token with its text, in a script, a template or a bound
attribute, so two components that show different messages are not equal there. The lines that import `useI18n` are left out,
and a `defineEmits` event keeps its name.

## A repository's check

A pull request needs one line, in a checkout that has the base's history:

```
omx-clone-detect --changed "origin/$BASE_REF"
```

A repository with a baseline runs `omx-clone-detect --check` over the whole tree as well.
