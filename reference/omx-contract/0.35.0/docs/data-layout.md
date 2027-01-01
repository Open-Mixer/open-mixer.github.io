<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!-- Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com> -->
# The data directory: one domain per file, placed by rule

`data/` holds the vocabulary and the facts no single package implements. Every file is an item map read by
`lib/data.mjs` and validated by the one schema; nothing else declares these words. The words are our own,
name-compatible with LV2 and CLAP: a word borrows the name the format already gives it, and the format's whole
vocabulary is mapped beside them, so a word is there before a consumer asks for it.

## The tree

```
data/
  (no declaration file since W12: the standard sample rates and quanta are omx-dsp's
   data/primitives/rates.json, the resource profile RESOURCE_* plugin-hostd-protocol's `resource` domain; the
   parameter scales and units are the `param` domain, contract.d/param/param.json)
  (the format terms are their owners' domains: the LV2 terms plugin-db's `lv2` domain, sorting pass V27a, plugin-db#66;
   the CLAP terms omx-clap's `clap` domain, V27b, clap#163, with their inventories and coverage checks)
```

The verbs are not here either: each package declares its own, in an item of kind `verbs` (docs/contract-dir.md "A
package's verbs"); the hosts they name are omx-clap's `HOSTING_VERB_HOSTS` (its `data/hosting/verb-hosts.json`, sorting pass V29). The hosting codes are not here. Since 3.0.0 they are omx-clap-core's, one file per dimension in its own
`data/hosting/`, installed as `contract.d/omx-clap/hosting/` (docs/hosting.md).

## Where a new word goes

| A word that is | Goes in | Its item |
|---|---|---|
| a resource a host plans for, its unit, its basis, a budget's scope | plugin-hostd-protocol's `resource` domain (W12) | `RESOURCE_<LIST>`, kind `words` |
| a host a verb's `implementedBy` names | omx-clap's `data/hosting/verb-hosts.json` (V29) | `HOSTING_VERB_HOSTS`, kind `words` |
| an LV2 term `<spec URI>#<name>` | plugin-db's `lv2` domain (V27a), with its mapping to the standard words | `LV2_<SPEC>_TERMS`, kind `terms` |
| a CLAP identifier declared in `clap/<header>.h` | omx-clap's `clap` domain (V27b), with its mapping to the standard words | `CLAP_<HEADER>_TERMS`, kind `terms` |

`<SPEC>` and `<HEADER>` are the file's path below its domain directory in upper snake case
(`ext/draft/scratch-memory` is `EXT_DRAFT_SCRATCH_MEMORY`). A file holds the items of its
domain only: `test/data-layout.test.mjs` fails on a file under `hosting/`, a codes item (CONTRACT_CODES is the `contract` domain's, `contract.d/contract/contract.json`), an LV2 URI
outside the file of its specification, a CLAP identifier outside the file of its header, and an item whose name is
not the one its path gives.

## Inside a file

- A code is `hosting.<group>...`, `contract.<group>.<reason>`, `reply.<group>.<reason>` or `panel.<group>.<reason>`
  (omx-panel's refusals, since 3.12.0), lower case; or, since 3.14.0, a console code as the console spells it (owner
  openmixer): a refusal code in UPPER_SNAKE (`BAD_TYPE`) or a message code in dotted kebab (`rt.budget`)
  that starts with none of the other families' prefixes. The console's catalog (`owner` openmixer) tells its keys from
  another owner's.
- A `codes` item's codes are sorted by name; the name is the operator-facing key a consumer reads the code by, and the
  code is never reworded. A reply code may carry `transient: true` (since 3.18.0, reply codes only): the refusal says
  nothing about the plugin or the request, and the same request may be taken later; the C vocabulary header has
  `<CODE>_TRANSIENT 1` for it and the TS render the property, so a client asks the property and keeps no list of codes
  (plugin-hostd-protocol#23). A reply code may carry `leavesNoMark: true` (since 3.22.0, reply codes only): the
  refusal leaves no mark on the plugin, no verdict and no history written for it, whether or not the same request may
  pass later (a refused pin); the C header has `<CODE>_LEAVES_NO_MARK 1` and the TS render the property. It is a
  property apart from `transient`. A changed code, or a reply code's changed `resp`, is a MAJOR change, an added one MINOR, a removed one MAJOR outside the
  development phase and MINOR in it (`semver`, as an item's removal). A code its writers stop writing is removed in the next release, never carried as retired: there is
  no backwards compatibility before the first public release. The release's changelog names the
  code that takes its place, if any, and every consumer that still read the key moves in its own pin bump.
- A code or a word may carry the one sentence a person sees for it, written by its owner beside it: `text`, the source
  sentence in English (`{ "en": "..." }`, the only language contract data holds: any other key is refused by the schema; a translation is the owner's
  catalog), and `args`, the ordered placeholder
  names it may use, each `{name}` in the sentence. The validator refuses a placeholder outside `args` (`code-text-arg`,
  `word-text-arg`); adding a sentence is MINOR, rewording it PATCH, removing it or changing `args` MAJOR. The renders
  carry it where they carry the code or word: `omx-contract/vocabulary.h`, `<stem>_vocabulary.h` and an owner header's codes
  section as `<MACRO>_TEXT_EN`, `<MACRO>_ARGS_COUNT` and `<MACRO>_ARGS_INIT`, `omx-contract.json` and the ts render as
  the entry's `text` and `args`, and `omx-vocabulary.schema.json` as `x-omx-texts`, keyed by the code or word. The schema
  declares the sentence once, `$defs/sentence` and `$defs/sentenceArgs`. Schema 3.12.0.
- **Catalogs.** A translation is never contract data: an owner ships one catalog per language, `catalogs/<lang>.json`
  in its tree, installed to `/usr/share/<owner>/catalogs/<lang>.json` by its rpm and its deb alike (omx-contract's own:
  `/usr/share/omx-contract/catalogs/`). A catalog is `{ "kind": "catalog", "lang": "ca", "owner": "<package>",
  "messages": { "<key>": { "text": "<sentence>", "by": "human" } } }` (`$defs/catalog`, which `catalogs/<lang>.json` names as its `$schema`). A key is a code of the owner, bare
  (`contract.dir.absent`), or a word as `<ITEM>.<word>` (`PLUGIN_DB_REASONS.no-cell`), since one word may belong to two
  items. `omx-contract validate` reads `catalogs/` beside the data directory and refuses a key that is no code or word
  the owner declares (`catalog-key`, a word key of an item that does not exist included) and a placeholder that is not
  one of that entry's `args` (`catalog-placeholders`). A domain's own catalogs name the item for a
  code too (docs/contract-dir.md, "Domains"). A key may be missing: the surface shows the source sentence. A
  surface renders through `@openmixer/omx-contract/catalog`: `loadCatalog(owner, lang)`, then `sentenceOf(catalog, key,
  text.en)` (the catalog's sentence, else the source sentence) and `fill(sentence, args)`; `catalogProblems` and
  `catalogKeys` are the checks, for an owner that validates its catalogs in its own build. A Python surface (Zynthian)
  reads the same shape with `share/omx-contract/omx_contract_catalog.py`, hand-written and installed in
  `share/omx-contract/`: `load_catalog(owner, lang)`, `sentence_of(catalog, key, source)` and `fill(sentence,
  args)`, no schema validation of its own (a surface only ever reads an installed catalog; `validate --catalogs`
  checks one at build time).
- **Language packs** (omx-contract#21). An entry of a catalog is
  `{ "text", "by": "human" }`, a person's entry, `{ "text", "by": "same", "source" }`, a sentence that is the same word as the English one it records the hash of (a unit name, not a glossary term; kept, never regenerated, stale like any entry when its source changes), or `{ "text", "by": "machine", "model", "source" }`, made by `model`
  from the source sentence whose sha256 (the lowercase hex of its UTF-8) is `source` (`$defs/catalogEntry`,
  `$defs/sourceHash`). A model's entry whose source sentence no longer hashes to its `source` is stale: both readers
  skip it and show the source sentence (`sourceHash`, `isStale`; `source_hash` in Python). `share/omx-contract/
  languages.json` (`$defs/languages`, installed by omx-contract-data) lists `languages`, the ones every owner ships a
  catalog of, and `test`, a non-Latin and a right-to-left language the generator makes on demand for the surfaces'
  rendering tests, never shipped. `omx-contract translate --lang <xx>` makes every missing or stale entry of a
  language through an OpenAI-compatible chat/completions endpoint (`OMX_TRANSLATE_URL`, `OMX_TRANSLATE_KEY`,
  `OMX_TRANSLATE_MODEL` or `--model`), in batches (`--batch`, 40); an answer that does not parse is asked again in
  halves. It spends no credit unasked: against a LiteLLM router it reads the model's fallbacks (`/router/settings`)
  and each group's providers (`/model_group/info`) before any call, and refuses a model that may be answered by a
  provider not running on one's own hardware (a cloud fallback) unless `OMX_TRANSLATE_ALLOW_PAID=1`; a batch the router
  answered through a fallback to any group not proven local is refused, and the run is red. An entry's `model` is the
  group the router answered with (its `x-litellm-model-group` header), else the model the answer names. Each answer
  passes the placeholder gate (exactly the source sentence's placeholders, each one of the key's
  `args`) or is refused, left out, and the run is red. A person's entry is never made again. `--source <file>` reads the source sentences from a file
  instead of contract data (#24): `{ "<key>": { "text", "args" } }`, a key starting with `_` (`_generated`) being the file's
  metadata and any other key that is no sentence refusing the file by name, so `--check` compares every catalog with the
  file's whole key set,
  for strings that are no contract data (a surface's own, keyed `WEB_UI.<domain>.<path>`), with `--catalogs` and
  `--package`; everything else, `--check` included, is the same. `--owner <tree>` reads the tree's declared code
  locations: its `data/` and, for an owner whose codes are one bare item file, `schema/codes.json` (kind `codes` at
  the top, wrapped as `<PACKAGE>_CODES`, as the owners' own gates wrap it). Where a file of the tree's `data/` names
  packages in `requires`, each is resolved first through `$OMX_CONTRACT_PATH`, then through the installed contract
  directory (pkg-config), the lookup `--installed` makes, so a reference into a required package resolves. A
  requirement found in neither is refused with `contract.requires.unresolved`, naming the requirement, every place
  looked and the `--installed` form to use; a tree whose catalogs hold keys and whose declared locations hold no code
  or word is refused with `contract.owner.codes-unlocated`, naming the places looked. Neither ever reports a key or a
  reference undeclared that the tree does declare. It runs at an owner's
  release preparation and its catalogs are committed; it refuses to run inside a package build, which has no network
  and must be reproducible. `omx-contract translate --check` is the release gate, with no endpoint: a listed language
  with no catalog, a key a catalog lacks, a stale entry, or an entry (a person's too) whose placeholders are not exactly
  the source sentence's, by the rule that refuses a model's answer, is red (`placeholders not in the source: {minuts};
  lost: {minutes}`). Each language is its own package built from the
  same spec and source: `<pkg>-langpack-<lang>` (rpm, `Supplements: (<data package> and langpacks-<lang>)`) and
  `<pkg>-l10n-<lang>` (deb), each holding its one catalog and requiring the data package at its own version.
- Every word and code `data/` declares carries its own source sentence (omx-contract#2); a word another package
  declares, in its own tree, may still have none until that package's lane adds it.
- A `words` item's words keep their declared order, which is part of the contract (a rating's severity, a band's
  ascent). A word may name its `group`, a word of the item its `groups` names, its `x` and `y`, words of the item its `axes` names (an axis word then states its `unit` and `scale`), and the format terms it is
  name-compatible with (`from: ["LV2_CORE_TERMS#latency", "CLAP_EXT_LATENCY_TERMS#latency"]`); each resolves.
- A `terms` item's terms are sorted by name (`omx-contract fmt` sorts them). The name is the format's own: an LV2
  term's local name (the specification's own URI after its bundle, `state.lv2`, apart from the term `state`), a CLAP string constant's text less
  `clap.`, any other CLAP identifier in lowerCamel less `CLAP_`. Beside the name stands the URI or the identifier, so
  the mapping reads against the format one line at a time.

## A term's status

Every term carries one:

| Status | Means | Carries |
|---|---|---|
| `used` | a consumer reads or writes it today | `by`: the consumers' files, `<repository>:<path>`; the console, whose tree is not public, as `openmixer:console` |
| `supported-later` | we will support it | `issue`: the issue that brings it |
| `out-of-scope` | we will not support it | `ruling`: why, with its source; `by` may still name a consumer that reads it to refuse it |

`word` names the contract's own word a term maps onto where the descriptor has one (LV2 `units:db` is the unit
`dB`, CLAP `CLAP_NOTE_DIALECT_MIDI_MPE` the dialect `midiMpe`). `deprecated` marks a term the format itself
deprecates.

## The inventory

The inventories of the installed formats and the checks that every term of them is mapped are the terms' owners':
plugin-db's for LV2 (`tools/lv2_inventory.py`, `tests/lv2_coverage_test.py`; V27a) and omx-clap's for CLAP
(`tools/clap_inventory.py`, `tests/clap_inventory_test.py`; V27b).

## The renders

The whole read renders the vocabulary generically, by kind, for the items of every file that carries no `render`
word of its own (docs/render.md): `omx-contract/vocabulary.h`, a string define per code (`OMX_` and the code in
upper snake case) and per word (`OMX_<ITEM>_<NAME>`) with each words item's `_COUNT` and `_INIT`;
`omx-vocabulary.schema.json`, a JSON Schema fragment with one `$defs.<ITEM>.enum` per codes and words item, for a
schema that references the words instead of repeating them; and the ts module's `<ITEM>_WORDS`, each words item's
words in order. A `terms` item is rendered to JSON and TypeScript only.
