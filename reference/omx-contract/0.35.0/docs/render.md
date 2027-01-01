<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!-- Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com> -->
# The render word: an owner's own renders

A package that owns definitions commits the C headers and the TypeScript module of its own items, held equal to them
by `render --check`. How they are framed and spelled is declared beside the items, in a file's `render` word, and the
tool reads the word. The tool itself names no item: an owner's spelling lives in the owner's files and nowhere else.

A proposed spec, [runtime-data.md](runtime-data.md), has most of the renders on this page stop as each domain moves to
its owner: data is read at run time by functions, and only the codes a compiler needs stay generated. Until it is
ruled and a domain moves, this page describes how that domain is rendered.

```json
{ "$schema": "../schema/omx-contract.schema.json",
  "render": {
    "c": [
      { "header": "omx-clap/host_limits.h", "project": "omx-clap-host",
        "banner": ["Rendered from HOSTED_STAGE_LIMITS and HOSTING_CODES of data/hosting.json, ..."],
        "brief": "The limits and refusal codes of the hosting code.", "includes": ["stddef.h"],
        "numbers": { "comment": "the stage and the host: every number the core reads", "prefix": "CLAP_HOST_",
                     "omit": ["worker*"], "levels": "*Dbfs" },
        "codes": { "comment": "the refusals the core returns", "prefix": "CLAP_HOST_CODE_" } },
      { "header": "omx-clap/hosted_stage_limits.h", "project": "omx-clap-host",
        "banner": ["..."], "brief": "The hosted stage's numbers, as the OMX_HOSTED_STAGE_ names a host reads.",
        "scalars": { "comment": "every number of the stage, sorted by name" } } ],
    "ts": { "module": "omx-clap-hosting" } },
  "HOSTED_STAGE_LIMITS": { "kind": "sheet", ... },
  "HOSTING_CODES": { "kind": "codes", ... } }
```

## A header

| Word | Meaning |
|---|---|
| `header` | The header's include path, under the output directory of `render --package`: every owner's under `<owner>/`, omx-contract's under `omx-contract/` too, no word repeated (docs/naming.md). Its include guard is that path, uppercased, every other character an underscore (`omx-clap/host_limits.h`: `OMX_CLAP_HOST_LIMITS_H`); no word names a guard. |
| `project` | The project its licence block names ("This file is part of ..."). |
| `banner` | The lines of the GENERATED comment after its first line: what the file is rendered from, in the owner's words. |
| `brief` | The `@brief` of its `@file` block. |
| `includes` | System headers it includes, in order. Optional. |
| `scope` | Which items its sections read: `file` (the default), the items of the file that declares it; `package`, every item of its package. |

and one section or more, in this order:

| Section | What it renders |
|---|---|
| `numbers` `{ comment, prefix, omit?, levels?, table? }` | Every sheet: field `f` as `<prefix><F>`, `F` in upper snake case; a field matching `levels` (a glob) is a level, a float literal, every other a non-negative integer, an unsigned literal; fields matching `omit` are left out. Each define carries the field's `docs` line as a trailing `///<` comment. With `table`, the same fields once more as the X-macro `<table>(X)`, one `X(<value>, "<field>")` per field in the sheet's order: a consumer that names a value at run time (omx-clap's unit words) expands it instead of typing the table again. |
| `codes` `{ comment, prefix }` | Every codes item: code `n` as `<prefix><N>`, a string literal, with its `doc`. |
| `strings` `{ comment, prefix, table }` | Every sheet of strings (every field a string, none nested: the schema's `$defs.sheetValue`), as the X-macro `<table>(X)`, one `X(<prefix><F>, "<f>", "<value>")` per field in the sheet's order, `<prefix><F>` the very name the `numbers` section defines for the field (`F` its `constCase`: `dbPerOct` is `DB_PER_OCT`) and the value quoted (a standard unit id carries `-`). `prefix` is the `numbers.prefix` of a sibling header of the package, so the first argument is a define that header renders; this header does not include it. It refuses by name, naming the header, the item and the field, a field the sibling sheet does not name (a field its `omit` leaves out included) and a value that is no `const` of `PARAM_UNITS` (a key such as `db`, a symbol such as `%`), and a read that lacks the sibling header or `PARAM_UNITS`. A field of the sibling with no row is not refused here: that is the owner's map check ([units.md](units.md), question 21). The section reads those two items read-only, beside its own file's ([units.md](units.md), the render shape). omx-clap's `omx_param_unit_ids.h` (`OMX_PARAM_UNIT_IDS(X)`, the CLAP unit code to the standard id) is its first header; test/fixtures/package-strings is the fixture, test/golden/strings its golden. In a domain, whose one root `x-render` is the render block of the root's `x-file` (the units sheet's), the strings header takes `scope: package` to reach the string sheet in its own `x-file`; the units header keeps the default scope and meets no string. The scope names no item: every string sheet of the package joins the table, so a package that ships a strings header this way holds one string sheet (omx-clap's map check holds it to that). |
| `scalars` `{ comment }` | Every number spelled `OMX_<macro>` as `omx-contract/numbers.h` spells it, sorted by macro. |
| `limits` `{ comment? }` | Every section of `omx-contract/numbers.h`, the same defines under the same comments: the tables, scalars, lists, sets and readouts. With `scope: package` this is an owner's whole header (omx-dsp's `omx-dsp/definitions.h`). |

A words item's X-macro in `omx-contract/vocabulary.h` is `OMX_<ITEM>(X)`, except for a name a released sheet header defines: the renderer holds that list (`RELEASED_SHEET_TABLES`, today `OMX_PARAM_UNITS`, the code sheet's table in omx-clap's `omx_param_units.h`), and such an item's X-macro is `OMX_<ITEM>_WORDS(X)`, so `PARAM_UNITS` is `OMX_PARAM_UNITS_WORDS(X)`. The list is fixed, not read from the renders present: the sheet and its header moved to omx-clap (V23d), and the name stays the same there (omx-contract#151). A words item has no slot to name its macro; the list is the rule.

A glob is a name, its start (`worker*`), its end (`*Dbfs`) or a part (`*Ring*`). `validate` refuses (rule `render-c`)
a section with nothing to render, a number that is neither a level nor a non-negative integer, a prose of more than one
line and two files that declare one header; the schema refuses an unknown word.

## The module

`ts.module` names the TypeScript module of the file's items: `<module>.js` and `<module>.d.ts`, each item exported
under its name with its literal type, as the whole ts render writes it; two files naming one module are refused.

## Rendering

```sh
omx-contract render --target c|ts --package <owner> --out <dir> [--check] [--data data | --contract-dir <dir>]
```

`--package` renders only that package's headers (c) or modules (ts), at their paths under `--out`; `--check` compares
exactly those files, so the owner's other files beside them are never reported as extra. Read from a contract
directory the package is one installed there; read from `--data` the data directory is the owner's own tree and is the
package named. Every reference resolves over the whole read. The json render is the whole read and takes no
`--package`.

Beside its headers and modules, `--package` renders the package's vocabulary: every codes and words item of its files
that carry no `render` word, spelled by kind exactly as the whole read spells it (docs/data-layout.md), so a file moves
between packages byte for byte and its C names do not change. A code is `OMX_` and the code in upper snake case, never
its key; a word is `OMX_<ITEM>_<NAME>`, each words item with its `_COUNT` and `_INIT`. The c target writes
`<package>/vocabulary.h` (guard `<PACKAGE>_VOCABULARY_H`, its path: docs/naming.md), the ts target `<stem>-vocabulary.js`
and `.d.ts` (each item exported under its name, and `<ITEM>_WORDS`), under `--out`. omx-contract's is
`omx-contract/vocabulary.h`: `render --target c --package omx-contract --out include` is `omx-contract/vocabulary.h` byte for byte, and
omx-clap's is `omx-clap/vocabulary.h`, guard `OMX_CLAP_VOCABULARY_H`, so the two include together.
A package with no such item renders no vocabulary file.

A set (`"kind": "set"`) may carry `standard` (3.21.0): the standard unit each id stands for, one PARAM_UNITS const
(contract.d/param, any group) per id in id order, so an owner keeps its own words and names the standard id of each
(omx-dsp's CURVE_UNITS: `hz` is `Hz`, `pc` is `percent`, `coef` is `coef`). A count that differs from the ids and a
const PARAM_UNITS lacks are refused by name (rule `set-standard`), and the field on any other kind by the schema. The
json render carries `standard` on the item, the ts render exports `<SET>_STANDARD` (`{ <id>: <const> }`), and the c
render `static const char *const OMX_<SET>_STANDARD[OMX_<SET>_COUNT]`, read by enumerator
(`OMX_CURVE_UNITS_STANDARD[OMX_CURVE_UNITS_HZ]` is `"Hz"`).

A set's C enumerator is `OMX_<SET>_<ID>`, the id in upper snake case, except an id that is a PARAM_UNITS const, in
any set (a unit set such as omx-dsp's METER_UNITS, or a mixed one): its enumerator is named from the id's PARAM_UNITS
title, the name `OMX_PARAM_UNITS_<TITLE>` already uses, so `dB` is `OMX_<SET>_DB`, `kHz` `_KHZ`, `dBFS` `_DBFS`, `dBu`
`_DBU`, `dBTP` `_DBTP` and `dBPerOct` `_DB_PER_OCT`, never `_D_B` (ruling of 2026-11-23, omx-contract#206; any dB id,
the devel wave 2026-11-24). The id stays the wire word.

A domain (docs/contract-dir.md, "Domains") renders ONE file, its codes header, and nothing else (docs/runtime-data.md:
its data is read at run time). `render --target c --package <domain>` writes `<owner>/<domain>_codes.h` under the
domain's owner (its `info.x-owner`), the words the owner's name already says left out (docs/naming.md: omx-panel's
`panel` is `omx-panel/codes.h`, plugin-hostd-protocol's `probe` `plugin-hostd-protocol/probe_codes.h`), guarded by
its path and installed as `<includedir>/<owner>/...`; omx-contract's `contract` domain is `omx-contract/codes.h`. In
a name a `/` of the domain is an `_` (`dsp/kernels`: `dsp_kernels_codes.h`). It holds the items marked `"x-c-codes": true`
(docs/contract-dir.md), the whole item, and no other. `<ITEM>` is the item's name in upper snake case, and every item
name of a domain starts with the domain's (`DSP_KERNELS_...` in `dsp/kernels`), so the domain is never spelled twice:

- per word, in declared order, `#define OMX_<ITEM>_<WORD> <code>`: `<WORD>` the word's title (its key) in upper snake
  case, `<code>` its `x-code` as an unsigned literal;
- per item, `#define OMX_<ITEM>_COUNT <n>`, its number of words;
- an item ALSO marked `"x-c-xmacro": true` (ruling 5: C uses it as struct fields or enum values) adds the X-macro
  `OMX_<ITEM>(X)`, one `X(OMX_<ITEM>_<WORD>, <WORD>)` per word in declared order.

For example, the domain `panel`, its item `PANEL_FAMILIES` marked `"x-c-codes": true`, and its word `utility` with
`x-code` 12 give `#define OMX_PANEL_FAMILIES_UTILITY 12u` in `omx-panel/codes.h`.

Nothing else: no `_INIT`, no `_TEXT_EN`, no `_ARGS_*`, no word string, no description, no X-macro without
`x-c-xmacro`, and no ts or python target. An item without `x-c-codes` renders nothing; a domain with no marked item
renders no header.

Every read carries a domain's range items, and its sheet and scalar items that carry an `x-file`, with no flag (a sheet
or a scalar with no `x-file` is read at run time only, as below): the data read of omx-contract's own
domains (TREE_DOMAINS), `--contract-dir` and `--installed` read each as its data form (a range a `travels` table, one
field per property with its `min`, `max`, `default`, `unit` and `scale`; a sheet its `value` and `docs`; a scalar its
`unit`, `none` for `""`, and `value`), so every render (c, ts, json) a consumer reads holds them. A name a package also
declares is refused, or dropped and named, as any duplicate is (`contract.item.duplicate`): one name is never declared
twice. A sheet, scalar or range whose value has no data form (a sheet holding lists of words or prose, as
omx-panel's gestures sheets do) is read at run time only: the read leaves it out of every render and names it (`runtimeOnly`; the command prints
one line each), and refuses nothing for it. `--with-domain` is the owner-package rebuild only, below: it is never needed to read a domain's items.

A domain may instead render as its data form does (3.21.0, omx-contract#139): there is no second renderer. The owner
renders its package as it does today, with the domain beside its data: `render --target c|ts --package <pkg> --data
data --with-domain contract.d/<domain>` rebuilds the data files the domain came from, adds the files still in `data/`,
and runs the data reader and the renders unchanged on that set. The files come out byte for byte those of the data form
but for their provenance lines, below (omx-clap's `omx-clap/host_limits.h`, `omx-clap/hosted_stage_limits.h`, `omx-clap-hosting.{js,d.ts}`,
`omx-clap/vocabulary.h` and `omx-clap-vocabulary.{js,d.ts}`, the last two also rendering its verbs, from
`contract.d/omx-clap/omx-clap.json`).
The files are those of the data form but for one line per item: a render's provenance of an item (the `/* ITEM (<path>) */`
of a header, the `@see <path>` of a ts module, a verb's `(<path>)`) names a domain item's domain document,
`contract.d/<domain>/<leaf>.json`, never the `data/<x-file>` the rebuild writes it to, a path that exists nowhere; a data
item keeps its `data/<file>` (3.21.0). This holds for every form that rebuilds a domain: `--installed` and
`--contract-dir` read the document's path off the domain they install, and `--data data --with-domain` off the
`--with-domain` directory (before omx-contract#241 that form named the `data/<x-file>` in every provenance line). The GENERATED line of a ts module that a domain's root `x-render` frames names
the same domain document (`... from omx-clap's contract.d/hosting/hosting.json, do not edit.`), never the root's
`data/<x-file>` (omx-contract#218); a C header's GENERATED comment is the owner's `banner` words and names no path.
A `--with-domain` directory is named as `install-contract-dir.sh --domain` names it: by its path after the last
`contract.d/` (`contract.d/plugin-hostd/grouping` is the domain `plugin-hostd/grouping`).
The rebuild, and nothing else:

- an item carries `x-file`, the data path it came from (`hosting.json`, `hosting/clap.json`); the items of one
  `x-file` make that file, in the document's order. An item with no `x-file` is read
  beside those files, under the domain document's own path, and rebuilt into none: `validate` judges it, another
  item's `x-from` may name one of its words (`--with-domain contract.d/term` gives `TERM_KINDS`), and no render holds it;
- the root's `x-render` is the `render` block of the file the root's `x-file` names (`hosting.json`); the other
  rebuilt files carry none, so which items render themselves and which go to the vocabulary is what it is today;
- every item carries `x-source` (its data `source`, when it had one), `x-since`, `description` and `x-why` (its data
  `why`, when it had one) as today; every rebuilt item starts `{ "kind", "since", "source", "doc", "why" }`, in that
  order;
- an item with `"x-kind": "codes"` (or no `x-kind`) is the data item `{ "kind": "codes", ..., "codes" }`: each of
  its `oneOf` words is one code in the written order, `const` the code, `x-name` its key (the macro stem,
  `clapExtensionsNotCovered`), then `description` its doc, `x-text` its English text (`{ "en": <x-text> }`; the other
  languages are the domain's catalogs) and `x-args` its args;
- an item with `"x-kind": "words"` is the data item `{ "kind": "words", ..., "groups", "words" }`: `groups` is its
  `x-groups`, and each of its `oneOf` words is one word in the written order, keyed by its `title`, as
  `{ "word": <const>, "group": <x-group>, "from": [<ITEM>#<x-term>...], "doc", "text", "args" }`, each key only when
  the word has it (plugin-db's `PLUGIN_DB_*` words items, which its own renders then read unchanged). The `x-from`
  of a rebuilt word reaches omx-contract's terms (the schema package), the document's own domain, its `info.x-owner`
  or a package the document declares in `info.x-requires` (docs/contract-dir.md, "Domains"); a `from` into any other
  package is refused by item, word, `x-from` and package (`contract.file.invalid`). An item with no `x-file` is never
  rebuilt, and its `from` is not checked here. A `from` may name a word of a words item as `<ITEM>#<title>`, as well as
  a term (docs/contract-dir.md, "Domains"); either is written into the rebuilt word as it stands, and the read of the
  contract directory resolves it. A from renders nothing in a header: the referencing word renders from its own
  `const`, `title` and `x-text`, as a word with a terms reference does (only the LV2 hints Turtle reads a `from`, and
  only a terms one);
- a word's `x-symbol`, `x-uri` and `x-dimension` are its `symbol`, `uri` and `dimension`, written after `word`, and an item's
  `x-dimensions` its `dimensions`, after `groups` (3.21.0, `PARAM_UNITS`);
- an item with `"x-kind": "set"` is the data item `{ "kind": "set", ..., "ids": [<const>...], "default": <x-default> }`
  (3.21.0, `PARAM_SCALES`);
- an item with `"x-kind": "verbs"` is the data item `{ "kind": "verbs", ..., "verbs" }`, each verb keyed by its
  `title` as `{ "verb": <const>, "format", "reply", "codes", "implementedBy", "since", "doc" }`; a code's `x-resp` and
  `x-transient` are its `resp` and `transient`, written after `code` (3.21.0, plugin-hostd-protocol's verbs);
- an item with `"x-kind": "terms"` is the data item `{ "kind": "terms", ..., "format", "spec", "version",
  "deprecated", "terms" }`, each term keyed by its `const` as its `x-term` (3.21.0, the LV2 and CLAP terms);
- an item with `"x-kind": "map"` is the data item `{ "kind": "formatMap", ..., "format", "rows" }`, each row keyed by
  its `const` as `{ "term": <x-term>, "from": <x-from>, "word": <x-word>, "extension": <x-extension>, "dropped":
  <x-dropped>, "doc": <description> }`, each key only when the row has it (omx-contract#191, plugin-hostd's
  `PLUGIN_HOSTD_CLAP_MAP` and `PLUGIN_HOSTD_LV2_MAP`; test/domain-map.test.mjs rebuilds both byte for byte those of
  plugin-hostd's data/formats at fac7531, its `$schema` and `requires` lines aside);
- an item with `"x-kind": "scalar"` is the data item `{ "kind": "scalar", ..., "unit": <x-unit>, "value": <x-value> }`
  (plugin-db's `PLUGIN_DB_PIN_SHA256_HEX_LEN`); it has no `oneOf`;
- an item with `"x-kind": "sheet"` is the data item `{ "kind": "sheet", ..., "value": <x-value>,
  "docs": <x-docs> }`, verbatim; it has no `oneOf`, so the loader's word lookups do not see it.

A domain that declares `info.x-requires` gives every file it rebuilds a `requires`, its first key: the declared
package and domain names in ascending order, no version (the devel wave 2026-11-24). A domain that declares none rebuilds its files with
no `requires`, as before.

A file both in `data/` and rebuilt from the domain (one `x-file` path) is refused by name: one source per file.

The same rebuild serves a render of an installed contract directory: `render --target c|ts --package <pkg> --installed
--with-domain <contractdir>/<domain>` (or `--contract-dir <dir>`) rebuilds the domain's data files into the installed
package its `info.x-owner` names, each at the place that package's own file would have (`<package>/<x-file>`, or the
manifest's `tree`), and reads them with the package's installed files; the domain directory of that name is then not
also read as a domain. `--with-domain` repeats: several domains of one owner (an item of one naming an item of the
other, the omx-clap `host` and `omx-clap` domains) rebuild into that one package in one read, and a file of one requires
the other by its domain name (`info.x-requires`), held to be in the read. An owner whose contract is only domains
(a domain-only owner, below) need not be installed: the render builds the package `info.x-owner` names from its domains
alone, at the domain's `info.version`. A consumer that renders another owner's vocabulary from the installed directory (the protocol's
`plugin-db/vocabulary.h`) gets the bytes the owner's data form gave. Refused by name: an `info.x-owner` that is an
installed domain, no package (`contract.package.absent`), a file the package both installs and rebuilds
(`contract.manifest.mismatch`), a package `info.x-requires` declares that is not installed
(`contract.package.absent`), and a rebuilt word's term that the package or domain its
`x-from` names does not declare (`contract.ref.unresolved`, `contract.ref.undeclared`, naming the word, the item and
both packages). A
domain without these words renders as above (index macros and `_COUNT`): `scan` and every domain today are unchanged.
The data form stays what it is.

Byte identity is held by three checks. omx-contract's own test converts omx-clap's `data/hosting*.json` into a
domain and `cmp`s the five outputs of the combined read against the pure data render, every provenance line of a
rebuilt file read with the domain document for its `data/<x-file>` and held to name it (a changed `x-text`, `x-value`
or `x-file` is red). test/domain-kinds.test.mjs holds one item of each kind (codes with `x-args`, words with groups,
`from`, args and a catalog in a second language, scalars, codes without args and a sheet) to golden data files byte for
byte, and the c and ts renders of `--with-domain` to those of the golden data, the provenance lines held to the domain
document the same way. The owner commits the rendered files and runs `render --check` with `--with-domain` at its own
build and in its CI (omx-clap: `make check-domain`), so a domain edit that is not re-rendered is red there. The owner commits its codes header and runs `render --check` on it at its own build, so a code
added to a domain needs no omx-contract release.

`--package` renders the package's verbs the same way, by kind (docs/contract-dir.md "A package's verbs"): every verb of
its `verbs` items as `<package>/host_verbs.h` (guarded by its path), omx-clap's `omx-clap/host_verbs.h`.
A verb is `OMX_VERB_<VERB>` and `OMX_VERB_<VERB>_FMT`, spelled alike in every header, so the whole read's header and a
package's include together; the table is `<stem>_host_verbs()`. A package that declares no verb renders no verbs file.

Two carriers follow their item to the package that declares it (owner ruling 2026-12-21, W12 D1 and D2). The rate tail, `OMX_DECLARED_RATES`, `OMX_DECLARED_RATE_COUNT` and
`omx_declared_rates_multiple_of()`, comes after the include guard of the first header of `OMX_` names (`scalars` or
`limits`) that holds `STANDARD_SAMPLE_RATES`, guarded on its own: omx-dsp's `omx-dsp/definitions.h`, and
`omx-contract/numbers.h` of a whole read that holds the rates. The resource hint carriers are rendered for the
package that owns the domain declaring the hints: `--package plugin-hostd-protocol` writes
`plugin-hostd-protocol/resource_hints.h` (with the words of that domain, `OMX_RESOURCE_{KINDS,UNITS,BASES,HINTS}_*`, which no
vocabulary header spells) with `--target c` and `omx-resource-hints.ttl` with `--target lv2` (docs/resource-hints.md);
`--target lv2` with `--package` is a usage refusal for a package that owns no hints.

The render of a whole read (no `--package`) writes `omx-contract/numbers.h` and, beside it at its own path, every declared header that spells no `OMX_` name (no `scalars`, no `limits`): the layout
omx-contract 2.14.0 installed. Beside them it writes `omx-contract/vocabulary.h`, and the json render
`omx-vocabulary.schema.json`, from every codes and words item of a file with no render word (docs/data-layout.md), and
`omx-contract/host_verbs.h` when the read declares a verb. An owner's items are items like any other, so their `OMX_` defines are in
omx-contract/numbers.h of a whole read once, not a second time. A define of a package header whose value names another
package's (a readout's `OMX_PARAM_SCALES_*` scale) needs that package's header included first.

## Links

`omx-contract links --check` takes a C name a header spells as naming its item, as it takes `OMX_<NAME>`: an `impl`
link to a function that reads `CLAP_HOST_CLAMP_DBFS` names `HOSTED_STAGE_LIMITS`; an omitted field is no name of it
(docs/contract-dir.md).

## Documentation

Every installed header, rendered or hand-written (`omx-contract/json_write.h`), is read by doxygen (`Doxyfile`,
`make doxygen-check`, omx-contract#64). A header opens with a `@file` block whose `@brief` says what it holds: doxygen
reads none of a file's globals without one, so a header with no `@file` block is refused before doxygen runs. Every
public declaration a header spells (a define, an enum and each of its members, a struct and each of its members, a
function and each of its parameters) carries a `/** */` block, spelled from the item that declares it: its `doc`, its
`unit` where it carries one, and the version its `since` names; the comment states the declaration's meaning, its
units and ranges, since when it is declared, and who owns the memory it names. A define's or a function's block
stands above its line, so the line stays as a reader greps it (a function's names each parameter and its return); an
enum's or a struct's member carries its one line as a trailing `///<`, as a word of the vocabulary does.

The declarations doxygen reports undocumented are the lines of `docs/doxygen-baseline.txt`, each `<header>: <text>`
with no line number, sorted: the gate compares doxygen's warnings with that list and refuses a warning the list does
not carry (a new or renamed public declaration must be documented) and a line the warnings no longer carry (a
declaration documented since is struck from the list in the same change). The list only shrinks; a change that
adds a line to it against its base is refused. With the list empty, every public declaration is documented.

`make doxygen-check` (`DOXYGEN_BASE`, `origin/main` unless named: the ref whose baseline this one must not exceed; an
empty one is refused) runs `tools/doxygen-gate.sh`; `--list` prints the current warnings, `--update` writes them as the
baseline only when they lower it. The gate refuses, by name, a header that hides code from doxygen (`@cond`), a `@file`
outside a doc comment, and a `Doxyfile` that suppresses what it counts (`EXCLUDE*`, `HIDE_UNDOC_*`, filters,
`ENABLED_SECTIONS`, `EXTRACT_ALL`, the `WARN_*` keys) or drops a setting it needs, read back through `doxygen -x`. Its
limit: a declaration under a preprocessor condition false with only `CLAP_ABI` predefined is not read, as a compiler
would not read it; the headers carry none. The script exits 0 at the baseline, 1 on a finding, 2 when it cannot run;
`make` exits 2 on either.

### The domains as a reference: `render --target md`

`omx-contract render --target md --out <dir>` (omx-contract#202, the lane's ruling of 2026-11-24) writes the read's
vocabularies as human-readable pages, a target of the one `render` command and no second generator: one page per
domain, `<dir>/<domain>.md` (a nested domain's `/` read `-`: `dsp-kernels.md`), and one per package for the items of
its classic data files, `<dir>/<package>.md`. It reads the same resolved items the json target reads, from `--data`,
`--installed` or `--contract-dir` (`--package <p>` keeps that package's pages). A page gives each item, in name order,
its name, kind, `since` and `doc`, then its `source` links when it has any (one line, `Source: impl ...; from ...`,
each link with its own `at` where it has one; a domain item's `x-source`, omx-contract#215); a words item a table of its words (the word, its key, its group, unit symbol or
dimension where it has one, and its `doc`), a codes item a table of its codes and their `doc`, a set its ids and
default, a list its values and unit, a scalar its value and unit, and a sheet a table of its fields and values.

It is also the doc check: an item with no `doc`, and a word or a code with none, is refused by page, item and word,
one line each, and nothing is written (exit 1). `--check` holds `<dir>` to a fresh render byte for byte, as every
target does. `make docs-site` writes omx-contract's pages under `$(DOCS_OUT)/domains/`; each owner publishes its own
domains' pages the same way, so a domain is published once, by the repository that owns it.
